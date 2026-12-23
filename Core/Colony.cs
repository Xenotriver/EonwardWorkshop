namespace Workshop;

public record Installation(string Id, string Site, Cell At, int Turn = 0, bool Upgrade = false,
    int Priority = 1, bool Eco = false, bool Off = false, bool Damaged = false, bool Disconnected = false,
    bool Absent = false, decimal Stock = 0, decimal Battery = 0)
{
    public Installation Clean() => this with { Stock = 0, Battery = 0, Damaged = false, Disconnected = false, Absent = false };
}
public record Hex(Habitat World, Profile Profile, Installation[] Items, long Credits = 50000, long Metal = 500,
    decimal Water = 100, decimal Waste = 0, long Time = 0, bool GridFailure = false);
public record MenuLayout(bool Right, bool Reverse, bool Compact, string Filter);
public record Scenario(string Id, string Name, Hex Initial, Hex Current, string Menu, long Actions, long Errors,
    long Undos, long? Seconds, string Notes, MenuLayout? Layout = null);
public record Complex(string Key, string Name, Habitat World, Profile Profile, Installation[] Items, Connection[] Connections);
public record Connection(string From, string To, string Type);
public record Link(string From, string To, string Type, decimal Rate);
public record Reading(Installation Item, Facility Spec, Plan Shape, string Status, decimal Kw, decimal Oxygen,
    decimal Water, decimal Waste, decimal ExportKw, decimal Efficiency);
public record Balance(Reading[] Nodes, Connection[] Connections, Link[] Links, decimal ProducedKw, decimal UsedKw, decimal ExportKw,
    decimal Oxygen, int Capacity, string[] Functions, long Cost, long Metal, Hex Next);
public record Operation(string Op, Installation? Item = null, string? ComplexKey = null);

public partial class Project
{
    public SiteRevision Site(string key) => Buildings.Samples.Concat(Sites).FirstOrDefault(s => s.Key == key)
        ?? throw new Fault("DEPENDENCY", "site", "Brak rewizji budynku " + key);

    public Facility ResolveAt(Hex hex, Installation item)
    {
        var variant = Site(item.Site).Variant;
        var spec = Buildings.Resolve(variant with { Environment = hex.World, Level = item.Upgrade ? 2 : variant.Level }).Spec;
        Data.Check(hex.Profile.Access?.Blocks("variant:"+item.Site)!=true,"TECH","site","Profil W7 blokuje wariant "+spec.Name+".");
        Data.Check(spec.OxygenPerHour==0 || hex.Profile.Access?.Blocks("recipe:oxygen")!=true,
            "TECH","recipe","Profil W7 blokuje produkcję tlenu.");
        Data.Check(hex.World.Biome != spec.ForbiddenBiome, "BIOME", "world.biome", $"Zakaz budowy · {hex.World.Biome}.");
        Data.Check(hex.Profile.Year >= spec.Year, "TECH", "profile.year", $"Wymagany profil od {spec.Year} r.");
        return spec;
    }

    // One region tile contains a square, metre-scaled construction lattice.
    public const int Width = 12;
    public const int Height = 9;
    public Balance Simulate(Hex hex)
    {
        Bench.CheckProfile(hex.Profile);
        Buildings.CheckWorld(hex.World);
        Data.Check(hex.Credits >= 0 && hex.Metal >= 0 && hex.Time >= 0 && hex.Water >= 0 && hex.Waste >= 0,
            "RESOURCES", "hex", "Ujemny bilans heksu.");
        Data.Check(hex.Items.Length <= Width*Height && hex.Items.Select(i => i.Id).Distinct().Count() == hex.Items.Length,
            "DUPLICATE", "items", "Sprawdź liczbę i identyfikatory instalacji.");
        var occupied = new HashSet<Cell>();
        var units = new List<Unit>();
        foreach (var item in hex.Items)
        {
            var spec = ResolveAt(hex,item);
            Data.Check(!string.IsNullOrWhiteSpace(item.Id) && item.Priority is >= 0 and <= 9 && (!item.Eco || spec.Eco)
                && item.Stock >= 0 && item.Stock <= spec.Capacity && item.Battery >= 0 && item.Battery <= spec.ReserveKwh,
                "UNIT", "items", "Sprawdź stan, tryb, priorytet i zapasy instalacji.");
            var shape = spec.Plan.Transform(item.Turn,item.At);
            foreach (var c in shape.Mask.Concat(shape.Service).Concat(shape.Exclusion))
            {
                var field = $"grid[{c.X},{c.Y}]";
                Data.Check(c.X is >= 0 and < Width && c.Y is >= 0 and < Height, "BOUNDS", field, "Poza siatką budowy.");
                Data.Check(occupied.Add(c), "COLLISION", field, $"Pole ({c.X}, {c.Y}) jest zajęte lub zastrzeżone.");
            }
            units.Add(new Unit(item,spec,shape));
        }
        var connections = new List<Connection>();
        foreach (var from in units)
        foreach (var to in units)
        {
            if (from == to) continue;
            if (from.Spec.SupplyKw > 0 && Connected(from.Port("powerOut"),to.Port("powerIn")))
                connections.Add(new(from.Item.Id,to.Item.Id,"power"));
            if (from.Spec.OxygenPerHour > 0 && to.Spec.Capacity > 0 && Connected(from.Port("oxygenOut"),to.Port("oxygenIn")))
                connections.Add(new(from.Item.Id,to.Item.Id,"oxygen"));
        }
        var incoming = connections.ToLookup(c => (c.To,c.Type),c => c.From);
        var outgoing = connections.ToLookup(c => (c.From,c.Type),c => c.To);
        var byId = units.ToDictionary(u => u.Item.Id);
        var links = new List<Link>();
        decimal water = hex.Water, waste = hex.Waste;
        var sources = units.Where(n => n.Spec.SupplyKw > 0).ToArray();
        foreach (var n in sources)
        {
            n.Kw = n.Spec.SupplyKw * n.Factor;
            if (n.Port("powerOut") == null) { n.Stop("Brak portu wyjściowego"); n.Kw = 0; }
            n.Available = Math.Min(n.Kw, n.Port("powerOut")?.Limit ?? 0);
        }
        // Power sources cannot consume power. Resolve tank loads before production.
        // Ties use construction order, which survives export and undo.
        foreach (var n in units.Where(n => n.Spec.SupplyKw == 0)
            .OrderByDescending(n => n.Spec.Capacity > 0).ThenBy(n => n.Item.Priority))
        {
            var b = n.Spec;
            if (n.Factor == 0) continue;
            var input = n.Port("powerIn");
            var providers = incoming[(n.Item.Id,"power")].Select(id => byId[id]).ToArray();
            var power = Math.Min(input?.Limit ?? 0, providers.Sum(s => s.Available));
            if (b.DemandKw * n.Factor > power + n.Item.Battery)
            {
                n.Factor = (power+n.Item.Battery)/b.DemandKw;
                n.Status = providers.Length == 0 ? "Brak zgodnego zasilania w zasięgu" : "Niedobór mocy";
            }
            if (b.WaterPerHour*n.Factor > water)
            {
                n.Factor = water/b.WaterPerHour;
                n.Status = "Niedobór wody";
            }
            var output = n.Port("oxygenOut");
            var sinks = outgoing[(n.Item.Id,"oxygen")].Select(id => byId[id]).Where(t => t.Factor > 0).ToArray();
            var space = Math.Min(output?.Limit ?? 0, sinks.Sum(t => t.Free));
            if (b.OxygenPerHour*n.Factor > space)
            {
                n.Factor = space/b.OxygenPerHour;
                n.Status = sinks.Length == 0 ? "Brak zgodnego magazynu w zasięgu" : "Pełny magazyn lub limit portu";
            }
            // Debit only actual work. Charge spare battery capacity after all consumers.
            n.Kw = Math.Min(power+n.Item.Battery,b.DemandKw*n.Factor);
            var draw = Math.Min(n.Kw,power);
            if (draw < n.Kw) n.Status = "Praca z rezerwy";
            n.Battery = Math.Max(0,n.Battery - (n.Kw - draw));
            Transfer(n, providers, draw, links);
            n.Water = Math.Min(water,b.WaterPerHour*n.Factor);
            water -= n.Water;
            n.Waste = b.WastePerHour*n.Factor;
            waste += n.Waste;
            var remaining = Math.Min(space,b.OxygenPerHour*n.Factor);
            foreach (var t in sinks)
            {
                var amount = Math.Min(remaining,t.Free);
                if (amount <= 0) continue;
                t.Received += amount;
                remaining -= amount;
                n.Oxygen += amount;
                links.Add(new(n.Item.Id,t.Item.Id,"oxygen",amount));
            }
        }
        foreach (var n in units.Where(n => n.Factor > 0 && n.Battery < n.Spec.ReserveKwh && n.Kw <= n.GridDraw))
        {
            var port = n.Port("powerIn");
            var providers = incoming[(n.Item.Id,"power")].Select(id => byId[id]).ToArray();
            var charge = Math.Min(n.Spec.ReserveKwh-n.Battery, Math.Min((port?.Limit ?? 0)-n.GridDraw,providers.Sum(s => s.Available)));
            Transfer(n,providers,charge,links);
            n.Battery += charge;
        }
        var readings = units.Select(n => new Reading(n.Item,n.Spec,n.Shape,n.Status,n.Kw,n.Oxygen,n.Water,n.Waste,
            hex.GridFailure ? 0 : n.Available,n.Factor)).ToArray();
        var next = hex with { Water = water, Waste = waste, Time = checked(hex.Time+1),
            Items = units.Select(n => n.Item with { Stock = n.Item.Stock+n.Received, Battery = n.Battery }).ToArray() };
        return new(readings,connections.ToArray(),links.ToArray(),sources.Sum(s => s.Kw),units.Sum(n => n.GridDraw),readings.Sum(n => n.ExportKw),
            units.Sum(n => n.Oxygen), units.Sum(n => n.Spec.Capacity),units.Select(n => n.Spec.Name).Distinct().ToArray(),
            units.Sum(n => (long)n.Spec.Cost), units.Sum(n => (long)n.Spec.Metal),next);
    }

    static bool Connected(Port? a, Port? b) => a != null && b != null && a.At.Distance(b.At) <= Math.Min(a.Range,b.Range);
    static void Transfer(Unit to, Unit[] providers, decimal amount, List<Link> links)
    {
        foreach (var source in providers)
        {
            var drawn = Math.Min(source.Available,amount);
            if (drawn <= 0) continue;
            source.Available -= drawn;
            to.GridDraw += drawn;
            amount -= drawn;
            links.Add(new(source.Item.Id,to.Item.Id,"power",drawn));
        }
    }
    sealed class Unit
    {
        public readonly Installation Item;
        public readonly Facility Spec;
        public readonly Plan Shape;
        public decimal Kw, GridDraw, Available, Received, Oxygen, Water, Waste, Battery, Factor;
        public string Status;
        public Unit(Installation item, Facility spec, Plan shape)
        {
            Item = item;
            Spec = spec;
            Shape = shape;
            Battery = item.Battery;
            Factor = item.Eco ? .5m : 1;
            Status = item.Eco ? "Tryb oszczędny" : "Praca";
            if (item.Damaged) { Factor *= spec.DamagedPercent/100m; Status = "Uszkodzenie"; }
            if (item.Absent && spec.Crew > 0) Stop("Brak załogi");
            if (item.Disconnected) Stop("Przerwa na przyłączu");
            if (item.Off) Stop("Wyłączono");
        }
        public void Stop(string why) { Status = why; Factor = 0; }
        public Port? Port(string type) => Shape.Ports.FirstOrDefault(p => p.Type == type);
        public decimal Free => Math.Max(0,Math.Min(Spec.Capacity - Item.Stock, (Port("oxygenIn")?.Limit ?? 0)*Factor)-Received);
    }

    public object Operate(Hex hex, Operation op)
    {
        var items = hex.Items.ToList();
        var credits = hex.Credits;
        var metal = hex.Metal;
        void Build(Installation item)
        {
            var spec = ResolveAt(hex,item);
            credits = checked(credits-spec.Cost);
            metal = checked(metal-spec.Metal);
            items.Add(item.Clean());
        }
        if (op.Op == "place")
        {
            Data.Check(items.Count == 0,"OCCUPIED","hex","Kompleks wymaga pustego heksu.");
            foreach (var part in FindComplex(op.ComplexKey).Items) Build(part);
        }
        else
        {
            var item = op.Item ?? throw new Fault("UNIT","item","Wybierz instalację.");
            if (op.Op == "build") Build(item);
            else
            {
                int i = items.FindIndex(n => n.Id == item.Id);
                Data.Check(i >= 0,"MISSING","item","Nie znaleziono instalacji.");
                var old = items[i];
                var spec = ResolveAt(hex,old);
                switch (op.Op)
                {
                    case "remove":
                        items.RemoveAt(i);
                        metal = checked(metal + spec.Metal/2);
                        break;
                    case "upgrade":
                        Data.Check(!old.Upgrade && Site(old.Site).Variant.Level == 1,"LEVEL","upgrade","Osiągnięto poziom II.");
                        items[i] = old with { Upgrade = true };
                        credits = checked(credits - Math.Max(0,ResolveAt(hex,items[i]).Cost-spec.Cost));
                        break;
                    case "set":
                        items[i] = old with { Priority = item.Priority, Eco = item.Eco, Off = item.Off,
                            Disconnected = item.Disconnected, Absent = item.Absent, Damaged = item.Damaged };
                        break;
                    default: throw new Fault("OP","op","Nieznana czynność.");
                }
            }
        }
        Data.Check(credits >= 0 && metal >= 0,"FUNDS","hex.credits",$"Brakuje {Math.Max(0,-credits)} kr i {Math.Max(0,-metal)} metalu.");
        var result = hex with { Items = items.ToArray(), Credits = credits, Metal = metal };
        return new { hex = result, balance = Simulate(result) };
    }
}
