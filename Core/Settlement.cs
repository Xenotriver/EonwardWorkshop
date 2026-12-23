namespace Workshop;

public record SettlementPack(int Schema, string Kind, string Model, string Root, SiteRevision[] Sites,
    Complex? Complex, Dictionary<string,string> Visuals);

public partial class Project
{
    public List<SiteRevision> Sites { get; init; } = [];
    public List<Complex> Complexes { get; init; } = [];
    public List<Scenario> Scenarios { get; init; } = [];
    public Complex FindComplex(string? key) => Complexes.Find(c => c.Key == key)
        ?? throw new Fault("MISSING", "complex", "Wybierz kompleks.");

    static void CheckKey(string key, string field)
        => Data.Check(Guid.TryParseExact(key, "N", out _) && key == key.ToLowerInvariant(),
            "REVISION",field,"Niepoprawny identyfikator rewizji.");

    public void CheckSettlements()
    {
        var ids = new HashSet<string>();
        foreach (var b in Sites)
        {
            CheckKey(b.Key,"site.key");
            Data.Check(ids.Add(b.Key),"DUPLICATE","site.key","Powielona rewizja budynku.");
            Buildings.Resolve(b.Variant);
        }
        foreach (var c in Complexes)
        {
            CheckKey(c.Key,"complex.key");
            Data.Check(ids.Add(c.Key) && !string.IsNullOrWhiteSpace(c.Name) && c.Items.Length > 0
                && c.Items.All(i => i == i.Clean() && i.Site != c.Key),
                "COMPLEX","complex.items","Sprawdź ID, nazwę, wnętrze, zapasy i samoodwołania.");
            Data.Check(Nominal(c).Connections.SequenceEqual(c.Connections),
                "DEPENDENCY","complex.connections","Sieć nie odpowiada portom i obrotom instalacji.");
        }
        foreach (var s in Scenarios)
        {
            CheckKey(s.Id,"scenario.id");
            Data.Check(ids.Add(s.Id) && s.Menu is "A" or "B" && !string.IsNullOrWhiteSpace(s.Name)
                && (s.Layout == null || s.Layout.Filter is "all" or "own" or "samples")
                && s.Actions >= 0 && s.Errors >= 0 && s.Undos >= 0 && s.Seconds is null or >= 0,
                "SCENARIO","scenario","Sprawdź nazwę i wyniki próby.");
            Simulate(s.Initial);
            Simulate(s.Current);
        }
    }

    // Nominal operation assumes sufficient feedwater but no stored product or battery charge.
    public Balance Nominal(Complex c) => Simulate(new(c.World,c.Profile,c.Items,Water:1_000_000_000));

    public SettlementPack PackSettlement(string key)
    {
        var complex = Complexes.Find(c => c.Key == key);
        var sites = complex == null ? new[]{ Site(key) } : complex.Items.Select(i => i.Site).Distinct().Select(Site).ToArray();
        var assets = sites.SelectMany(s => new[]{s.Variant.Base.Visual,s.Variant.Visual ?? s.Variant.Base.Visual})
            .Distinct().ToDictionary(k => k,k => Buildings.Visuals[k]);
        return new(1,"settlement",Buildings.Model,key,sites,complex,assets);
    }

    public string UnpackSettlement(SettlementPack pack)
    {
        Data.Check(pack is { Schema:1, Kind:"settlement", Model:Buildings.Model, Sites:not null, Visuals:not null },
            "MODEL","pack.model","Niezgodny format lub reguły kolonii.");
        foreach (var site in pack.Sites)
        {
            var known = Buildings.Samples.Concat(Sites).FirstOrDefault(s => s.Key == site.Key);
            if (known == null) Sites.Add(site);
            else Data.Check(Data.Encode(known) == Data.Encode(site),"CONFLICT","sites.key","Inna treść przypiętej rewizji.");
        }
        if (pack.Complex is { } complex)
        {
            Data.Check(complex.Key == pack.Root,"DEPENDENCY","root","Nieprawidłowy klucz kompleksu.");
            var old = Complexes.Find(c => c.Key == complex.Key);
            if (old == null) Complexes.Add(complex);
            else Data.Check(Data.Encode(old) == Data.Encode(complex),"CONFLICT","complex.key","Kolizja kompleksów.");
        }
        CheckSettlements();
        var expected = PackSettlement(pack.Root);
        Data.Check((expected.Complex == null) == (pack.Complex == null) &&
            expected.Sites.Select(s => s.Key).Order().SequenceEqual(pack.Sites.Select(s => s.Key).Order()),
            "DEPENDENCY","sites","Niekompletna lista rewizji.");
        Data.Check(expected.Visuals.Count == pack.Visuals.Count && expected.Visuals.All(kv => pack.Visuals.GetValueOrDefault(kv.Key) == kv.Value),
            "ASSET","visuals","Brak lub zmiana modelu wizualnego.");
        return pack.Root;
    }

    public object Settlement(Request q)
    {
        Hex HexInput() => q.Hex ?? throw new Fault("HEX","hex","Wskaż heks.");
        Variant Input() => q.Variant ?? Site(q.Id).Variant;
        switch (q.Action)
        {
            case "building": return Buildings.Resolve(Input());
            case "building-compare":
                var left = Buildings.Resolve(Input());
                var right = Buildings.Resolve(q.Other ?? throw new Fault("VARIANT","other","Wskaż drugi wariant."));
                return new { left, right, cost = right.Spec.Cost-left.Spec.Cost, kw = right.Spec.DemandKw-left.Spec.DemandKw };
            case "save-building":
                var revision = new SiteRevision(Data.Id(),Input());
                Sites.Add(revision);
                return revision;
            case "colony":
                if (q.Operation != null) return Operate(HexInput(),q.Operation);
                return Simulate(HexInput());
            case "save-scenario":
                var s = q.Scenario ?? throw new Fault("SCENARIO","scenario","Wskaż scenariusz.");
                Scenarios.Add(s);
                return s.Id;
            case "complex": return Nominal(FindComplex(q.Id));
            case "save-complex":
                var hex = HexInput();
                var network = Simulate(hex);
                var c = new Complex(Data.Id(),q.Name,hex.World,hex.Profile,hex.Items.Select(i => i.Clean()).ToArray(),network.Connections);
                Complexes.Add(c);
                return c;
            case "settlement-pack": return PackSettlement(q.Id);
            case "settlement-unpack": return UnpackSettlement(q.SettlementPack ?? throw new Fault("PACKAGE","pack","Wskaż paczkę."));
            default: throw new Fault("COMMAND","action","Nieznana operacja.");
        }
    }
}
