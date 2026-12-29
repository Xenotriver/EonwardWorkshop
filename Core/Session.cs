using Sim.Hardware;
using System.Text.Json;

namespace Workshop;

// Callers own the project snapshot and commit only after a successful command.
public static class Session
{
    public static object Problem(Exception ex)=>ex switch
    {
        Fault f=>f.Report,
        JsonException j=>new {code="JSON",field=j.Path,message="Sprawdź format, typ i kompletność danych. "+j.Path},
        IOException=>new {code="IO",field="workspace",message="Sprawdź pliki projektu i dostęp do katalogu."},
        _=>new {code="INVALID",field="request",message="Nieprawidłowe dane. "+ex.Message}
    };

    public static object Catalog()=>new {version=Data.App,model=Data.Model,candidate=Physics.Model,taperRatio=Physics.TaperRatio,maxChambers=DesignLimits.MaxChambers,
        physicsOptions=new PhysicsOptions(),physicsExample=Physics.Example,profiles=new[]{Bench.Early,Bench.Late},
        research=new {Research.Model,Research.Example,Research.Units},
        settlement=new {Buildings.Model,Buildings.CellMeters,Buildings.Samples,Buildings.Worlds,Buildings.Visuals,Project.Width,Project.Height},
        modules=Payloads.Parts,functions=Payloads.Functions,slots=Payloads.Slots,assemblyModel=Project.AssemblyModel,
        presets=EnginePresetCatalogue.All.Select((p,i)=>Bench.Preset(p,Bench.Late) with {Id=(i+1).ToString("x32")}),
        liquids=HardwareCatalogue.LiquidPairs,solids=HardwareCatalogue.SolidPropellants,
        tech=Bench.Technologies,limits=Bench.Limits,grains=Enum.GetNames<GrainGeometry>(),
        curves=EngineCurve.PresetNames.ToDictionary(x=>x,x=>EngineCurve.Preset(x)),
        defaults=new[]{EngineDesign.PressureFedDefault,EngineDesign.TurbopumpDefault,EngineDesign.SolidDefault}};

    public static Project Parse(string raw)
    {
        using var root=JsonDocument.Parse(raw);
        Data.Check(root.RootElement.TryGetProperty("schema",out var schema) && schema.ValueKind==JsonValueKind.Number && schema.TryGetInt32(out int n) && n is 1 or 2 or 3 or 4,
            "SCHEMA","schema","Nowszy lub nieznany format. Plik pozostał nietknięty.");
        if(schema.GetInt32()==4)
            Data.Check(root.RootElement.TryGetProperty("researchDraft",out var graph) && graph.ValueKind==JsonValueKind.Object,
                "INCOMPLETE","researchDraft","Brak szkicu technologii.");
        if(schema.GetInt32()>=3)
            foreach(var field in new[]{"sites","complexes","scenarios"})
                Data.Check(root.RootElement.TryGetProperty(field,out var items) && items.ValueKind==JsonValueKind.Array,
                    "INCOMPLETE",field,"Niekompletna biblioteka kolonii.");
        if(schema.GetInt32()>=2)
            Data.Check(root.RootElement.TryGetProperty("builds",out var builds) && builds.ValueKind==JsonValueKind.Array,
                "INCOMPLETE","builds","Niekompletna biblioteka rakiet i ładunków.");
        foreach(var field in new[]{"version","draft","library","profiles","lots","trials","clock","credits","metal"})
            Data.Check(root.RootElement.TryGetProperty(field,out var part) && part.ValueKind!=JsonValueKind.Null,
                "INCOMPLETE",field,"Niekompletny projekt. Przywróć poprzedni zapis.");
        var p=Data.Read<Project>(raw);
        p.Validate();
        return p;
    }

    public static object Execute(Project p,Request q,CancellationToken cancel,bool web)
    {
        bool recovering=q.Action=="restore";
        bool write=Commands.Writes(q) && !q.DryRun;
        Data.Check(!write || q.Version==null || q.Version==p.Version,"STALE","version","Projekt zmieniono w innym oknie. Odśwież widok.");
        if(write && q.Transaction!=null)
        {
            Data.Check(!p.Transactions.Contains(q.Transaction),"REPEAT","transaction","Operacja została już zapisana.");
            p.Transactions.Add(q.Transaction);
        }
        object value;
        if(web && q.Action=="list")
            value=new { p.Schema,p.Version,p.Name,p.Draft,p.Profiles,p.Library,p.Builds,p.Sites,p.Complexes,p.Scenarios,p.ResearchDraft,p.Credits,p.Metal,p.Clock,p.Lots,
                trials=p.Trials.Select(t=>new { t.Id,t.At,t.Spec.Name,t.Sweep,t.Model }) };
        else if(q.Action=="trial") value=p.Trials.Single(t=>t.Id==q.Id);
        else value=recovering ? new { restored=true }:Commands.Run(p,q,cancel);
        if(write)
        {
            cancel.ThrowIfCancellationRequested();
            p.Version++;
            p.Schema=4;
            p.Validate();
        }
        return new {p.Version,value};
    }
}
