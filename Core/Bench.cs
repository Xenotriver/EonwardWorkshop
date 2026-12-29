using Sim.Hardware;
using System.Reflection;
using System.Text.Json;
using System.Text.Json.Serialization;

namespace Workshop;

public class Fault(string code, string field, string message) : Exception(message)
{
    public object Report => new { code, field, message = Message };
}

public static class Data
{
    public const string App = "0.7.1";
    public const string SimVersion = "04740505667893b1e7fb7e515b658d12b24b6974";
    public const string Model = "Sim.Hardware@" + SimVersion + "+lab1";
    public static readonly JsonSerializerOptions Json = new()
    {
        PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
        UnmappedMemberHandling = JsonUnmappedMemberHandling.Disallow,
        Converters = { new JsonStringEnumConverter(null, false) }
    };
    public static string Encode<T>(T obj) => JsonSerializer.Serialize(obj, Json);
    public static T Read<T>(string text) => JsonSerializer.Deserialize<T>(text, Json)
        ?? throw new Fault("EMPTY", "json", "Brak danych.");
    public static string Id() => Guid.NewGuid().ToString("N");
    public static void Check([System.Diagnostics.CodeAnalysis.DoesNotReturnIf(false)] bool ok, string code, string field, string message)
    {
        if (!ok) throw new Fault(code, field, message);
    }
}

public record Profile(string Id, string Name, int Year, string[] Tech, [property:JsonIgnore(Condition=JsonIgnoreCondition.WhenWritingNull)] Access? Access=null);
public record Reference(string Source = "", string Conditions = "", double? ThrustKn = null,
    double? Seconds = null, string Origin = "estimate");
public record Blueprint(string Id, string Name, int Year, string Family, string? Preset,
    EngineDesign Design, Profile Profile, Reference Reference, bool Lab = false, int Seed = 42,
    double Duration = 0, bool Historical = false,
    [property:JsonIgnore(Condition=JsonIgnoreCondition.WhenWritingNull)] EngineVisual? Visual = null);
public record Note(string Code, string Field, string Message, bool Error = false);
public record Report(EngineDesign Requested, EngineDesign? Applied, EngineDesign Game,
    EnginePerformance? Performance, EngineTestOutcome? Outcome, double? EventTimeS, EngineTestSample[] Samples,
    List<Note> Notes, bool Experimental, string Model = Data.Model)
{
    [JsonIgnore(Condition=JsonIgnoreCondition.WhenWritingNull)]
    public int? FailedEngine {get;init;}
    public bool Valid => Performance != null && !Notes.Any(n => n.Error);
}
public record Sweep(string Field, double[] Values);
public record Point(double Value, double? Applied, double? Game, double? ThrustKn,
    double? Isp, double? Flow, string Status, string? Outcome, Note[] Notes);

public static class Bench
{
    public static readonly Dictionary<string,string> Technologies = new()
    {
        ["pressure"]="Zasilanie ciśnieniowe", ["pump"]="Turbopompy", ["solid"]="Silniki stałopaliwowe",
        ["bell"]="Dysza dzwonowa", ["multi"]="Wiele komór", ["high"]="Ciśnienie powyżej 40 bar",
        ["lunar_launchers"]="Rakiety księżycowe", ["curve"]="Sterowanie ciągiem"
    };
    public static Profile Early => new("early","1946 · Start",1946,["pressure","solid","multi"]);
    public static Profile Late => new("late","1969 · Pełny dostęp",1969,Technologies.Keys.ToArray());
    public static readonly Dictionary<string, DesignRange> Limits = typeof(DesignLimits).GetFields()
        .Where(f => f.FieldType == typeof(DesignRange))
        .ToDictionary(f => JsonNamingPolicy.CamelCase.ConvertName(f.Name), f => (DesignRange)f.GetValue(null)!);

    public static Blueprint Preset(EnginePreset preset, Profile profile)
    {
        var b = EngineBenchmarks.Find(preset.Id);
        return new(Data.Id(),preset.Name,profile.Year,preset.Name.Split(' ')[0],preset.Id,
            preset.Design,profile,new(b?.SourceUrl ?? "Eonward · "+preset.Id,
            b == null ? "Preset gry" : "Ciąg na poziomie morza, czas lotu pojazdu",
            b?.SeaLevelThrustKn,b?.FlightBurnSeconds,b==null ? "estimate":"source"));
    }

    public static IEnumerable<string> Required(Blueprint spec)
    {
        var d=spec.Design;
        yield return d.Architecture switch
        {
            EngineArchitecture.SolidMotor=>"solid", EngineArchitecture.PressureFed=>"pressure", _=>"pump"
        };
        if (d.Nozzle==NozzleType.Bell) yield return "bell";
        if (d.ChamberCount>1 || d.EngineCount>1) yield return "multi";
        if (d.Architecture!=EngineArchitecture.SolidMotor && d.ChamberPressureBar>40) yield return "high";
        if (d.ThrustCurve!=null) yield return "curve";
        if (EnginePresetCatalogue.Find(spec.Preset)?.RequiredTech is string tech) yield return tech;
    }

    public static void CheckProfile(Profile p)
    {
        Data.Check(p is {Name.Length: >0 and <=100, Year: >=1900 and <=2200, Tech:not null}
            && (p.Id is "early" or "late" || Guid.TryParseExact(p.Id,"N",out _))
            && p.Tech.All(Technologies.ContainsKey) && p.Tech.Distinct().Count()==p.Tech.Length,
            "PROFILE","profile","Niepoprawny profil technologii.");
        p.Access?.Check();
    }
    public static void CheckSpec(Blueprint spec)
    {
        Data.Check(spec is { Design:not null, Profile:not null, Reference:not null, Family:not null, Name:not null }
            && Guid.TryParseExact(spec.Id,"N",out _), "BLUEPRINT","id","Sprawdź ID, profil i kompletność projektu.");
        CheckProfile(spec.Profile);
        spec.Visual?.Validate();
        Data.Check(spec.Year is >=1900 and <=2200 && spec.Seed>=0 && spec.Duration is >=0 and <=1e6,
            "INPUT","year/seed/duration","Rok 1900–2200, ziarno i czas próby muszą być nieujemne.");
        Data.Check(spec.Reference is {ThrustKn: null or >0, Seconds: null or >0, Source:not null, Conditions:not null,
            Origin:"estimate" or "source" or "derived"}, "REFERENCE","reference","Sprawdź wartości odniesienia i ich pochodzenie.");
        Data.Check(spec.Preset==null || EnginePresetCatalogue.Find(spec.Preset)!=null,
            "DEPENDENCY","preset","Brak wskazanego presetu w katalogu Sim.");
        var d=spec.Design;
        Data.Check(d.Cluster==null || DesignLimits.ValidRings(d.Cluster)
            && d.ChamberCount<=DesignLimits.MaxChambers/d.EngineCount,
            "CLUSTER","design.cluster","Do 8 pierścieni i 64 wylotów w zespole. Tylko środek może mieć jeden silnik.");
        Data.Check(d.ThrustCurve==null || d.ThrustCurve.Count<=128 && d.ThrustCurve.All(p=>p!=null),
            "CURVE","thrustCurve","Błędna lista punktów krzywej.");
        Data.Check(Enum.IsDefined(d.Architecture) && Enum.IsDefined(d.Grain) && Enum.IsDefined(d.Nozzle)
            && Enum.IsDefined(d.ChamberMode) && Enum.IsDefined(d.Quality), "ENUM","design","Nieznany typ parametru.");
    }

    public static Report Evaluate(Blueprint spec)
    {
        CheckSpec(spec);
        var d=spec.Design;
        var game=d.Normalized();
        var applied=game;
        var notes=new List<Note>();
        var experiment=false;
        Report Gap() => new(d,null,game,null,null,null,[],notes,experiment);
        var solid=d.Architecture==EngineArchitecture.SolidMotor;
        if (d.ThroatDiameterMm<=0 || d.ExitDiameterMm<=d.ThroatDiameterMm)
            notes.Add(new("GEOMETRY","exitDiameterMm","Wylot musi być szerszy niż dodatnia gardziel.",true));
        if (!solid && d.ChamberDiameterMm<=d.ThroatDiameterMm)
            notes.Add(new("GEOMETRY","chamberDiameterMm","Komora musi być szersza od gardzieli.",true));
        if (solid && (d.GrainOuterDiameterMm<=d.ThroatDiameterMm || 2*d.GrainWebMm>=d.GrainOuterDiameterMm && d.Grain!=GrainGeometry.EndBurner))
            notes.Add(new("GRAIN","grainWebMm","Sprawdź grubość, średnicę ziarna i gardziel.",true));
        // Compare every field against the game normalization before running anything.
        var raw=JsonSerializer.SerializeToElement(d,Data.Json);
        var norm=JsonSerializer.SerializeToElement(game,Data.Json);
        foreach (var prop in raw.EnumerateObject())
        {
            var field=prop.Name;
            if (prop.Value.GetRawText()==norm.GetProperty(field).GetRawText()) continue;
            bool extra=spec.Lab && (field=="exitDiameterMm" || field=="chamberDiameterMm" && !solid)
                && prop.Value.GetDouble()>Limits[field].Max && prop.Value.GetDouble()<=20000;
            if (extra)
            {
                applied=field=="exitDiameterMm" ? applied with {ExitDiameterMm=d.ExitDiameterMm}
                    : applied with {ChamberDiameterMm=d.ChamberDiameterMm};
                experiment=true;
            }
            var detail=prop.Value.ValueKind==JsonValueKind.Number
                ? $"{prop.Value} → {norm.GetProperty(field)}" : "wartość niezgodna z katalogiem";
            notes.Add(new(extra?"EXTRAPOLATION":"NORMALIZATION",field,
                $"Sim: {detail}. "+(extra?"LAB używa wpisanej wartości poza zakresem gry.":"Odmowa zmiany wejścia. Sprawdź zakres i jednostkę."),!extra));
        }
        foreach(var band in spec.Profile.Access?.Bands ?? [])
        {
            if (solid && band.Field is "chamberPressureBar" or "chamberDiameterMm" or "pumpMarginPercent") continue;
            var value=raw.GetProperty(band.Field).GetDouble();
            if (band.Field=="chamberPressureBar" && value>40 && !spec.Profile.Tech.Contains("high")) continue;
            if(value<band.Min || value>band.Max)
                notes.Add(new("TECH",band.Field,$"Profil W7 · {band.Field} {band.Min}–{band.Max} {band.Unit}."));
        }
        foreach(var key in Required(spec).Except(spec.Profile.Tech))
            notes.Add(new("TECH",key,"Produkcja wymaga technologii „"+Technologies[key]+"”."));
        if (notes.Any(n=>n.Error)) return Gap();
        try
        {
            var perf=experiment ? EngineEvaluator.EvaluatePrepared(applied) : EngineEvaluator.Evaluate(d);
            if (!perf.CanRunTest)
            {
                notes.Add(new("NO_BURN","chamberPressureBar","Brak podtrzymanego ciągu w wybranych warunkach.",true));
                notes.AddRange(perf.Flags.Select(f=>new Note(f.Code,"sim",f.Detail)));
                return Gap();
            }
            if (!double.IsFinite(perf.ThrustN) || !double.IsFinite(perf.BurnTimeS))
                throw new ArithmeticException();
            var run=EngineTestRunner.RunPrepared(perf,0,(ulong)spec.Seed);
            var cut=spec.Duration>0 && spec.Duration<perf.BurnTimeS;
            var t=cut?spec.Duration:perf.BurnTimeS;
            var events=run.EventTimeS>=0 && run.EventTimeS<=t;
            var samples=cut ? run.Samples.Where(s=>s.TimeS<=t).ToArray() : run.Samples.ToArray();
            if(cut && (samples.Length==0 || samples[^1].TimeS<t))
            {
                // Add a sample at the requested cutoff, using the same game interpolator.
                samples=[..samples,EngineTestRunner.SampleAt(perf,run.Outcome,run.EventTimeS,t)];
            }
            if (!solid && applied.ThrustCurve==null)
            {
                var cf=perf.ThrustN/(perf.ThroatAreaM2*perf.ChamberPressureBar*1e5*applied.ChamberCount*applied.EngineCount);
                if (Math.Abs(cf-.05)<1e-10)
                    notes.Add(new("MODEL_FLOOR","exitDiameterMm",
                        "Sim ogranicza współczynnik ciągu od dołu do 0,05. Płaski przebieg przy zwiększaniu wylotu wynika z reguły modelu."));
            }
            foreach(var flag in perf.Flags) notes.Add(new(flag.Code,"sim",flag.Detail));
            var report=new Report(d,applied,game,perf,events ? run.Outcome : EngineTestOutcome.Nominal,
                events?run.EventTimeS:null,samples,notes,experiment)
            {
                FailedEngine=events && d.EngineCount>1 ? 1+spec.Seed%d.EngineCount : null
            };
            _=Data.Encode(report); // Reject non-finite numbers in nested samples too.
            return report;
        }
        catch(Exception ex) when(ex is ArithmeticException or ArgumentException or JsonException)
        {
            notes.Add(new("NUMERIC","design","Model nie zwrócił skończonych wartości dla tych danych.",true));
            return Gap();
        }
    }

    public static PropertyInfo SeriesProperty(Sweep series)
    {
        var name=series.Field;
        Data.Check(name!=null && Limits.ContainsKey(name) && series.Values is {Length:>0 and <=500},
            "SERIES","values","Wybierz parametr i od 1 do 500 wartości.");
        return typeof(EngineDesign).GetProperty(name,BindingFlags.IgnoreCase|BindingFlags.Instance|BindingFlags.Public)!;
    }

    public static Point[] Series(Blueprint spec,Sweep series,CancellationToken cancel)
    {
        var prop=SeriesProperty(series);
        return series.Values.Select(v=>{
            cancel.ThrowIfCancellationRequested();
            var d=spec.Design with {};
            prop.SetValue(d,v);
            var r=Evaluate(spec with {Design=d});
            var p=r.Performance;
            return new Point(v,r.Applied==null?null:(double?)prop.GetValue(r.Applied),(double?)prop.GetValue(r.Game),
                p?.ThrustN/1000,p?.SpecificImpulseS,p?.MassFlowKgS,
                !r.Valid?"invalid":r.Experimental?"lab":r.Notes.Count>0?"warning":"ok",
                r.Outcome?.ToString(),r.Notes.ToArray());
        }).ToArray();
    }
}
