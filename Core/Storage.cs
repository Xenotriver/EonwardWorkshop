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
    static Project Load(string file) => Session.Parse(File.ReadAllText(file));
    void Save(Project p,bool recovering)
    {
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
        var result=Session.Execute(p,q,cancel,web);
        if(Commands.Writes(q) && !q.DryRun) Save(p,recovering);
        return result;
    }
    public void Start()
    {
        if(!File.Exists(FileName) && !File.Exists(Backup)) Execute(new Request("init"));
    }
}
