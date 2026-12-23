namespace Workshop;

public readonly record struct Cell(int X, int Y)
{
    public Cell Move(Cell delta) => new(X + delta.X, Y + delta.Y);
    public Cell Rotate(Cell anchor, int turn)
    {
        var c = new Cell(X - anchor.X, Y - anchor.Y);
        for (int i = 0; i < turn; i++) c = new(-c.Y, c.X);
        return c.Move(anchor);
    }
    public int Distance(Cell c) => Math.Abs(X - c.X) + Math.Abs(Y - c.Y);
}
public record Port(Cell At, string Type, int Range = 3, int Limit = 1000);
public record Plan(Cell[] Mask, Cell Anchor, Port[] Ports, Cell[] Doors, Cell[] Service, Cell[] Exclusion, int[] Turns)
{
    public Plan Transform(int turn, Cell position)
    {
        Data.Check(Turns.Contains(turn), "TURN", "plan.turns", "Niedozwolony obrót.");
        Cell Map(Cell c) => c.Rotate(Anchor, turn).Move(new(position.X - Anchor.X, position.Y - Anchor.Y));
        return new(Mask.Select(Map).ToArray(), position, Ports.Select(p => p with { At = Map(p.At) }).ToArray(),
            Doors.Select(Map).ToArray(), Service.Select(Map).ToArray(), Exclusion.Select(Map).ToArray(), Turns);
    }
    public void Validate()
    {
        Data.Check(Mask.Length > 0 && Mask.Contains(Anchor), "ANCHOR", "plan.anchor", "Punkt odniesienia musi leżeć na obrysie.");
        Data.Check(Turns.Length > 0 && Turns.All(t => t is >= 0 and < 4) && Turns.Distinct().Count() == Turns.Length,
            "TURN", "plan.turns", "Wybierz dozwolone obroty.");
        var cells = Mask.Concat(Service).Concat(Exclusion).ToArray();
        Data.Check(cells.Distinct().Count() == cells.Length && cells.All(c => c.X is >= -3 and <= 3 && c.Y is >= -3 and <= 3),
            "MASK", "plan.mask", "Obrys i strefy muszą zajmować osobne pola siatki 7 × 7.");
        bool Edge(Cell c) => Mask.Contains(c) && Mask.Count(a => a.Distance(c) == 1) < 4;
        Data.Check(Doors.All(Edge), "DOOR", "plan.doors", "Wejście musi leżeć na krawędzi.");
        for (int i = 0; i < Ports.Length; i++)
        {
            var p = Ports[i];
            Data.Check(Edge(p.At) && p.Type is "powerIn" or "powerOut" or "oxygenIn" or "oxygenOut"
                && p.Range is > 0 and <= 24 && p.Limit is > 0 and <= 100000 && Ports.Count(a => a.Type == p.Type) == 1,
                "PORT", $"plan.ports[{i}].at", $"Sprawdź pole ({p.At.X}, {p.At.Y}) na krawędzi, typ, zasięg i limit portu.");
        }
    }
}

public record Habitat(string Body, string Biome, string Terrain, bool Breathable, bool Cold, bool Radiation);
public record Facility(string Name, Plan Plan, string Visual, int Cost, int Metal, int Hours, int Crew, int Seats,
    int DemandKw, int SupplyKw, int WaterPerHour, int OxygenPerHour, int WastePerHour, int Capacity,
    int ReserveKwh, int DamagedPercent, bool Eco, string ForbiddenBiome = "Ocean", int Year = 1946);
public record Variant(Facility Base, Habitat Environment, int Level = 1, int? Cost = null, int? DemandKw = null,
    string? Visual = null, Plan? Layout = null, Plan? UpgradeLayout = null);
public record Addition(string System, string Reason, int Cost, int Kw);
public record Resolved(Facility Spec, Addition[] Rules, int InheritedCost, int InheritedKw, string[] Overrides);
public record SiteRevision(string Key, Variant Variant);

public static class Buildings
{
    public const string Model = "Workshop/W5-W6.1";
    public const int CellMeters = 5;
    public static readonly Habitat[] Worlds = [
        new("Ziemia", "Step", "Równina", true, false, false),
        new("Księżyc", "Regolit", "Krater", false, true, true),
        new("Mars", "Pustynia", "Równina", false, true, true)
    ];
    // Portable vector assets. Only the known glyphs are accepted on import.
    public static readonly Dictionary<string,string> Visuals = new()
    {
        ["lab"] = "M3 19V9L12 3L21 9V19ZM8 19V13H16V19M12 3V0",
        ["solar"] = "M4 4H20L22 16H2ZM12 4V21M7 21H17M3 10H21",
        ["plant"] = "M3 21V10L10 6V12L16 8V3H20L21 21ZM7 16H10M14 16H17",
        ["tank"] = "M5 6C5 1 19 1 19 6V18C19 23 5 23 5 18ZM5 6C5 11 19 11 19 6M5 16H19"
    };
    static Plan Shape(params string[] ports) => new([new(0,0)], default,
        ports.Select(k => new Port(default, k)).ToArray(), [], [], [], [0,1,2,3]);
    static SiteRevision Sample(string key, Facility spec) => new(key, new(spec, Worlds[0]));
    public static readonly SiteRevision[] Samples = [
        Sample("lab", new("Laboratorium", Shape("powerIn") with {
            Mask = [default, new(1,0), new(0,1)], Doors = [new(0,1)], Service = [new(0,2)], Exclusion = [new(2,0)] },
            "lab", 900, 12, 8, 2, 4, 60, 0, 0, 0, 0, 0, 30, 50, true)),
        Sample("solar", new("Elektrownia", Shape("powerOut"), "solar", 1200, 20, 6, 0, 0, 0, 500, 0, 0, 0, 0, 0, 0, false)),
        Sample("plant", new("Tlenownia", Shape("powerIn", "oxygenOut"), "plant", 800, 10, 4, 0, 0, 180, 0, 10, 8, 2, 0, 0, 50, true)),
        Sample("tank", new("Magazyn tlenu", Shape("oxygenIn"), "tank", 400, 5, 2, 0, 0, 0, 0, 0, 0, 0, 80, 0, 100, false))
    ];

    public static void CheckWorld(Habitat h) => Data.Check(new[]{h.Body,h.Biome,h.Terrain}.All(s => !string.IsNullOrWhiteSpace(s)),
        "WORLD", "environment", "Podaj ciało, biom i teren.");

    public static Resolved Resolve(Variant v)
    {
        var b = v.Base;
        var h = v.Environment;
        CheckWorld(h);
        b.Plan.Validate();
        v.Layout?.Validate();
        v.UpgradeLayout?.Validate();
        Data.Check(Visuals.ContainsKey(b.Visual) && Visuals.ContainsKey(v.Visual ?? b.Visual),
            "ASSET", "visual", "Brak modelu wizualnego.");
        Data.Check(!string.IsNullOrWhiteSpace(b.Name) && b.Year is >= 1 and <= 9999 && b.Hours > 0 && b.Seats >= b.Crew
            && b.DamagedPercent is >= 0 and <= 100 && v.Level is 1 or 2,
            "FACILITY", "base", "Sprawdź nazwę, miejsca obsady, rok, czas, sprawność lub poziom.");
        Data.Check(new[]{b.Cost,b.Metal,b.Hours,b.Seats,b.Crew,b.DemandKw,b.SupplyKw,b.WaterPerHour,b.OxygenPerHour,
            b.WastePerHour,b.Capacity,b.ReserveKwh,v.Cost ?? 0,v.DemandKw ?? 0}.All(n => n is >= 0 and <= 1000000),
            "RANGE", "base", "Parametry muszą być w zakresie 0–1 000 000.");
        Data.Check(b.Capacity == 0 || b.OxygenPerHour == 0, "CYCLE", "base.capacity",
            "Wydziel magazyn tlenu i producenta do osobnych instalacji.");
        Data.Check(b.SupplyKw == 0 || (b.DemandKw == 0 && (v.DemandKw ?? 0) == 0 && b.Crew == 0 && b.WaterPerHour == 0 && b.OxygenPerHour == 0 && b.WastePerHour == 0),
            "CYCLE", "base.supplyKw", "Źródło energii musi działać niezależnie od odbiorców i receptur.");
        var rules = new List<Addition>();
        void Add(string name, string why, int cost, int kw) => rules.Add(new(name,why,cost,b.SupplyKw > 0 ? 0 : kw));
        if (h.Terrain != "Równina") Add("Fundament", h.Terrain, 120, 0);
        if (h.Cold) Add("Izolacja", "Mróz", 80, 4);
        if (h.Radiation) Add("Osłony", "Promieniowanie", 180, 0);
        if (h.Biome is "Pustynia" or "Regolit") Add("Filtry", h.Biome, 45, 2);
        if (!h.Breathable && b.Crew > 0)
        {
            Add("Hermetyzacja", "Brak powietrza", 140, 6);
            Add("Podtrzymywanie życia", $"Obsada {b.Crew}", 90*b.Crew, 8*b.Crew);
            Add("Redundancja", h.Radiation ? "Załoga · promieniowanie" : "Załoga", h.Radiation ? 120 : 60, h.Radiation ? 8 : 4);
        }
        if (v.Level == 2) Add("Ulepszenie II", "Wydajność +50%", b.Cost/2, b.DemandKw/2);
        var cost = b.Cost + rules.Sum(a => a.Cost);
        var kw = b.DemandKw + rules.Sum(a => a.Kw);
        Data.Check(v.DemandKw == null || v.DemandKw >= kw - b.DemandKw, "CONFLICT", "variant.demandKw",
            $"Dodatki wymagają co najmniej {kw-b.DemandKw} kW.");
        int Scale(int n) => v.Level == 2 ? n + n/2 : n;
        var layout = v.Level == 2 ? v.UpgradeLayout ?? v.Layout : v.Layout;
        var spec = b with { Cost = v.Cost ?? cost, DemandKw = v.DemandKw ?? kw, Plan = layout ?? b.Plan,
            Visual = v.Visual ?? b.Visual, SupplyKw = Scale(b.SupplyKw), Capacity = Scale(b.Capacity),
            WaterPerHour = Scale(b.WaterPerHour), OxygenPerHour = Scale(b.OxygenPerHour), WastePerHour = Scale(b.WastePerHour) };
        var edits = new List<string>();
        if (v.Cost != null) edits.Add("Koszt");
        if (v.DemandKw != null) edits.Add("Pobór");
        if (layout != null) edits.Add("Obrys");
        if (v.Visual != null) edits.Add("Model");
        return new(spec, rules.ToArray(), cost, kw, edits.ToArray());
    }
}
