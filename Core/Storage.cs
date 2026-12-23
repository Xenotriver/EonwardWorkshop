using System.Text.Json;

namespace Workshop;

public sealed class Storage(string folder)
{
    public string Folder {get;}=Path.GetFullPath(folder);
    string FileName=>Path.Combine(Folder,"project.json");
    string Backup=>FileName+".bak";
    public int FontScale
    {
        get
        {
            string path=Path.Combine(Folder,"view.local");
            return File.Exists(path) && int.TryParse(File.ReadAllText(path),out var n) && n is >=75 and <=160 ? n : 100;
        }
        set
        {
            Data.Check(value is >=75 and <=160,"SCALE","scale","Skala od 75 do 160%.");
            File.WriteAllText(Path.Combine(Folder,"view.local"),value.ToString());
        }
    }
    static Project Load(string file)
    {
        var raw=File.ReadAllText(file);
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
    void Save(Project p,bool recovering)
    {
        p.Schema=4;
        p.Validate();
        var temp=Path.Combine(Folder,Data.Id()+".tmp");
        using(var stream=new FileStream(temp,FileMode.CreateNew,FileAccess.Write))
        {
            JsonSerializer.Serialize(stream,p,Data.Json);
            stream.Flush(true);
        }
        if(File.Exists(FileName)) File.Replace(temp,FileName,recovering?FileName+"."+Data.Id()+".broken":Backup);
        else File.Move(temp,FileName);
    }
    public object Execute(Request q,CancellationToken cancel=default,bool web=false)
    {
        Directory.CreateDirectory(Folder);
        using var guard=new FileStream(Path.Combine(Folder,".lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None);
        var exists=File.Exists(FileName);
        bool recovering=q.Action=="restore";
        Data.Check(!exists || q.Action!="init","EXISTS","workspace","Projekt już istnieje.");
        Data.Check(exists || recovering || q.Action=="init","MISSING","workspace","Brak projektu. Użyj init.");
        if(recovering && exists)
        {
            try { Load(FileName); }
            catch(Fault f) when(f.Message.Contains("Nowszy")){throw;}
            catch(Exception ex) when(ex is JsonException or Fault or InvalidOperationException or NullReferenceException){}
        }
        var p=recovering?Load(Backup):exists?Load(FileName):new Project();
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
            Save(p,recovering);
        }
        return new {p.Version,value};
    }
    public void Start()
    {
        if(!File.Exists(FileName) && !File.Exists(Backup)) Execute(new Request("init"));
    }
}
