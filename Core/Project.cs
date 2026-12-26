using Sim.Hardware;
using System.Text.Json;

namespace Workshop;

public record Revision(string Key, int Number, Blueprint Spec);
public record Package(int Schema, string Kind, string Model, Revision Item, string[] Dependencies);
public record Trial(string Id, DateTimeOffset At, Blueprint Spec, Sweep? Sweep, JsonElement Result, string Model);
public record Quote(int Units, string Mode, string Factory, string Grade, int Seed, long UnitPrice,
    long UnitMetal, long Credits, long Metal, int Hours, double Quality, bool Estimated, string[] Blockers,Need[]? Bill=null);
public record Lot(string Id, string Revision, Quote Order, long Ready, int Reserved=0, int Mounted=0,int Used=0,Draw[]? Draws=null)
{
    public int Free => Order.Units-Reserved-Mounted-Used;
}

public partial class Project
{
    public int Schema {get;set;}=4;
    public string Name {get;set;}="Moja pracownia";
    public long Version {get;set;}
    public Blueprint Draft {get;set;}=Bench.Preset(EnginePresetCatalogue.Find("v2_a4_model39")!,Bench.Late);
    public List<Profile> Profiles {get;init;}=[Bench.Early,Bench.Late];
    public List<Revision> Library {get;init;}=[];
    public List<Lot> Lots {get;init;}=[];
    public List<Trial> Trials {get;init;}=[];
    public long Credits {get;set;}=100_000_000;
    public long Metal {get;set;}=10_000;
    public long Clock {get;set;}
    public List<string> Transactions {get;init;}=[];

    public Revision Find(string key) => Library.SingleOrDefault(r=>r.Key==key)
        ?? throw new Fault("MISSING","revision","Nie znaleziono rewizji.");
    public void Validate()
    {
        Data.Check(Schema is 1 or 2 or 3 or 4,"SCHEMA","schema","Nieobsługiwany format projektu.");
        Bench.CheckSpec(Draft);
        CheckSettlements();
        Research.CheckShape(ResearchDraft);
        Data.Check(Library.Select(r=>r.Key).Distinct().Count()==Library.Count,"DUPLICATE","library","Powielone rewizje.");
        foreach(var r in Library) ValidateRevision(r);
        foreach(var trial in Trials) trial.Spec.Visual?.Validate();
        Data.Check(Builds.Select(b=>b.Key).Distinct().Count()==Builds.Count,"DUPLICATE","builds","Powielone projekty.");
        foreach(var b in Builds)CheckBuild(b);
        foreach(var p in Profiles) Bench.CheckProfile(p);
        foreach(var l in Lots)
        {
            if(!IsBuild(l.Revision))Find(l.Revision);
            Data.Check(l.Free>=0 && l.Mounted>=0 && l.Used>=0 && l.Reserved>=0 && l.Order.Units>0,"INVENTORY","lot","Uszkodzona partia.");
        }
        Data.Check(Metal>=0 && Credits>=0 && Clock>=0,"BALANCE","credits","Ujemny stan scenariusza.");
    }
    static void ValidateRevision(Revision r)
    {
        Bench.CheckSpec(r.Spec);
        Data.Check(r.Number>0 && r.Key==r.Spec.Id+"-"+r.Number && !string.IsNullOrWhiteSpace(r.Spec.Name),
            "REVISION","key","Sprawdź ID, numer i nazwę rewizji.");
    }
    public Revision Release(Blueprint spec)
    {
        var report=Bench.Evaluate(spec);
        Data.Check(report.Valid,"INVALID","design",report.Notes.FirstOrDefault(n=>n.Error)?.Message??"Sprawdź projekt.");
        var number=Library.Where(r=>r.Spec.Id==spec.Id).Select(r=>r.Number).DefaultIfEmpty().Max()+1;
        var item=new Revision(spec.Id+"-"+number,number,spec);
        ValidateRevision(item);
        Library.Add(item);
        Draft=spec;
        return item;
    }
    public Package Export(Revision r)=>new(1,"engine",Data.Model,r,Bench.Required(r.Spec).ToArray());
    public Revision Import(Package p)
    {
        Data.Check(p is { Schema:1,Kind:"engine",Model:Data.Model,Item:not null,Dependencies:not null },
            "SCHEMA","package","Oczekiwano paczki silnika dla tej wersji Workshop i Sim.");
        ValidateRevision(p.Item);
        Data.Check(p.Dependencies.Order().SequenceEqual(Bench.Required(p.Item.Spec).Order()),
            "DEPENDENCY","dependencies","Brak zależności lub obce odwołanie w paczce.");
        Data.Check(Bench.Evaluate(p.Item.Spec).Valid,"INVALID","design","Niepoprawna geometria w paczce.");
        var prev=Library.Find(r=>r.Key==p.Item.Key);
        Data.Check(prev==null || Data.Encode(prev)==Data.Encode(p.Item),"CONFLICT","key","Rewizja o tym ID ma inną treść.");
        var profile=p.Item.Spec.Profile;
        var known=Profiles.Find(x=>x.Id==profile.Id);
        Data.Check(known==null || Data.Encode(known)==Data.Encode(profile),"CONFLICT","profile","Kolizja ID profilu technologicznego.");
        if(known==null) Profiles.Add(profile);
        if(prev==null) Library.Add(p.Item);
        return p.Item;
    }
    public Quote Estimate(Revision r, Request q)
    {
        Data.Check(q.Units is >0 and <=10000,"QUANTITY","units","Podaj całkowitą liczbę sztuk od 1 do 10 000.");
        Data.Check(q.Mode is "Creative" or "Instant" or "Simulation" && q.Grade is "standard" or "premium"
            && q.Factory is "A" or "B" && q.Seed>=0,"ORDER","mode","Nieznane parametry zamówienia.");
        var spec=r.Spec with { Profile=Draft.Profile };
        var evaluation=Bench.Evaluate(spec);
        Data.Check(evaluation.Valid,"INVALID","design","Niepoprawna konstrukcja.");
        var perf=evaluation.Performance!;
        var preset=EnginePresetCatalogue.Find(spec.Preset);
        bool estimated=preset==null || Data.Encode(preset.Design)!=Data.Encode(spec.Design);
        var factor=(q.Grade=="premium"?1.25:1)*(q.Factory=="B"?1.15:1);
        var price=checked((long)Math.Ceiling((estimated?Math.Max(1,perf.CostCredits):preset!.Credits)*factor));
        var metal=estimated?(long)Math.Max(1,Math.Ceiling(perf.DryMassKg/10)):preset!.Metals;
        var hours=estimated?Math.Clamp(metal,1,1000):preset!.Hours;
        var time=checked((int)Math.Ceiling(hours*q.Units*(q.Factory=="B"?.75:1)*(q.Grade=="premium"?1.2:1)));
        var creative=q.Mode=="Creative";
        var credits=creative?0:checked(price*q.Units);
        var total=creative?0:checked(metal*q.Units);
        var blocks=new List<string>();
        if(!creative)
        {
            blocks.AddRange(evaluation.Notes.Where(n=>n.Code=="TECH").Select(n=>n.Message));
            if(evaluation.Experimental) blocks.Add("Wariant LAB jest dostępny wyłącznie w Creative.");
            if(Credits<credits) blocks.Add("Brak kredytów.");
            if(Metal<total) blocks.Add("Brak metalu.");
        }
        var quality=Math.Round(Math.Clamp(perf.Reliability*100+(q.Grade=="premium"?5:0)+
            (new Sim.Time.DeterministicRandom((ulong)q.Seed).NextDouble()-.5)*4,0,100),2);
        return new(q.Units,q.Mode,q.Factory,q.Grade,q.Seed,price,metal,credits,total,time,quality,estimated,blocks.ToArray());
    }
    public Lot Produce(Revision r, Request q)
    {
        var order=Estimate(r,q);
        Data.Check(order.Blockers.Length==0,"BLOCKED","order",string.Join(" ",order.Blockers));
        var ready=q.Mode=="Simulation"?checked(Math.Max(Clock,Lots.Where(l=>l.Order.Factory==q.Factory)
            .Select(l=>l.Ready).DefaultIfEmpty().Max())+order.Hours):Clock;
        Credits-=order.Credits;
        Metal-=order.Metal;
        var batch=new Lot(Data.Id(),r.Key,order,ready);
        Lots.Add(batch);
        return batch;
    }
    public object Move(Request q)
    {
        var i=Lots.FindIndex(l=>l.Id==q.Id);
        Data.Check(i>=0,"MISSING","lot","Nie znaleziono partii.");
        var lot=Lots[i];
        if(q.Action=="cancel")
        {
            Data.Check(lot.Ready>Clock,"FINISHED","lot","Partia już gotowa.");
            foreach(var d in lot.Draws??[])Assign(d,-1);
            Credits+=lot.Order.Credits;
            Metal+=lot.Order.Metal;
            Lots.RemoveAt(i);
            var prior=Math.Max(Clock,lot.Ready-lot.Order.Hours);
            for(int j=0;j<Lots.Count;j++)
                if(Lots[j].Order.Factory==lot.Order.Factory && Lots[j].Ready>lot.Ready)
                    Lots[j]=Lots[j] with {Ready=Lots[j].Ready-(lot.Ready-prior)};
            return lot;
        }
        Data.Check(lot.Ready<=Clock && q.Units is >0 and <=10000,"STATUS","units","Sprawdź liczbę i dostępność partii.");
        var next=q.Action switch
        {
            "reserve"=>lot with {Reserved=lot.Reserved+q.Units},
            "return"=>lot with {Reserved=lot.Reserved-q.Units},
            "mount"=>lot with {Reserved=lot.Reserved-q.Units,Mounted=lot.Mounted+q.Units},
            "unmount"=>lot with {Mounted=lot.Mounted-q.Units},
            _=>throw new Fault("ACTION","action","Nieznana operacja.")
        };
        Data.Check(next.Free>=0 && next.Reserved>=0 && next.Mounted>=0,"STOCK","units","Za mało sztuk o wymaganym statusie.");
        return Lots[i]=next;
    }
}

public record Request(string Action="", string Id="", string Name="", Blueprint? Spec=null,
    Profile? Profile=null, Package? Package=null, Sweep? Sweep=null, string Mode="Instant",
    int Units=1, int Seed=42, string Grade="standard", string Factory="A", long Hours=1,
    string? Transaction=null, long? Version=null, bool DryRun=false, long? Credits=null, long? Metal=null, int Scale=100,
    PhysicsOptions? Options=null,Payload? Payload=null,Rocket? Rocket=null,Bundle? Bundle=null,
    string Source="fill",int Limit=1000,Saturn? Example=null,
    Variant? Variant=null,Variant? Other=null,Hex? Hex=null,Operation? Operation=null,
    Scenario? Scenario=null,SettlementPack? SettlementPack=null,
    ResearchGraph? Graph=null,ResearchPack? ResearchPack=null,int Study=0);

public static class Commands
{
    public static bool Writes(Request q) => q.Action is "init" or "draft" or "profile" or "switch" or "release"
        or "import" or "produce" or "advance" or "reserve" or "return" or "mount" or "unmount"
        or "cancel" or "test" or "sweep" or "balance" or "rename" or "restore" or "compare"
        or "save-build" or "saturn" or "unpack" or "save-building" or "save-complex" or "save-scenario" or "settlement-unpack"
        or "tech-save" or "tech-import" or "tech-profile";
    public static object Run(Project p,Request q,CancellationToken cancel)
    {
        var spec=q.Spec??p.Draft;
        switch(q.Action)
        {
            case "tech-save": case "tech-import": case "tech-export": case "tech-validate":
            case "tech-explain": case "tech-profile": return p.ResearchCommand(q);
            case "init": case "rename":
                if(q.Name.Trim().Length>0) p.Name=q.Name.Trim();
                return new {p.Name,p.Schema};
            case "list": return p;
            case "draft": Bench.CheckSpec(spec); return p.Draft=spec;
            case "validate":
                if(q.Package!=null) return p.Import(q.Package);
                p.Validate();
                return Bench.Evaluate(spec);
            case "evaluate": return Bench.Evaluate(spec);
            case "release": return p.Release(spec);
            case "export": return p.Export(p.Find(q.Id));
            case "import": return p.Import(q.Package??throw new Fault("PACKAGE","package","Wskaż paczkę."));
            case "switch":
                var active=p.Profiles.SingleOrDefault(x=>x.Id==q.Id)??throw new Fault("PROFILE","id","Brak profilu.");
                return p.Draft=p.Draft with {Profile=active};
            case "profile":
                var profile=(q.Profile??throw new Fault("PROFILE","profile","Brak profilu.")) with {Id=Data.Id()};
                Bench.CheckProfile(profile);
                p.Profiles.Add(profile);
                return p.Draft=p.Draft with {Profile=profile};
            case "payload":case "generate":
                var cargo=q.Payload??(q.Id!=""?p.FindBuild(q.Id).Payload:null)??new Payload(Data.Id(),"Satelita",Seed:q.Seed);
                var activeProfile=q.Profile??p.Draft.Profile;
                Bench.CheckProfile(activeProfile);
                return q.Action=="generate"?Payloads.Generate(cargo,activeProfile,q.Limit):Payloads.Assess(cargo,activeProfile);
            case "rocket":
                var vehicle=q.Rocket??p.FindBuild(q.Id).Rocket??throw new Fault("ROCKET","id","Wybierz rakietę.");
                return Launch.Analyze(p,q.Options==null?vehicle:vehicle with {Options=q.Options});
            case "save-build":return p.SaveBuild(q);
            case "pack":return p.Pack(p.FindBuild(q.Id));
            case "unpack":return p.Unpack(q.Bundle??throw new Fault("BUNDLE","bundle","Brak paczki."));
            case "saturn":return Saturn.Install(p,q.Example);
            case "quote": return p.IsBuild(q.Id)?p.EstimateBuild(p.FindBuild(q.Id),q):p.Estimate(p.Find(q.Id),q);
            case "produce": return p.IsBuild(q.Id)?p.MakeBuild(p.FindBuild(q.Id),q):p.Produce(p.Find(q.Id),q);
            case "advance":
                Data.Check(q.Hours is >0 and <=1000000000,"TIME","hours","Podaj dodatnią liczbę godzin.");
                return p.Clock=checked(p.Clock+q.Hours);
            case "balance":
                Data.Check(q.Credits is >=0 and <=1000000000000 && q.Metal is >=0 and <=100000000,
                    "RESOURCE","credits","Sprawdź stan zasobów.");
                p.Credits=q.Credits.Value;
                p.Metal=q.Metal.Value;
                return new {p.Credits,p.Metal};
            case "reserve":case "return":case "mount":case "unmount":case "cancel":return p.Move(q);
            case "physics":case "compare":case "test":case "sweep":case "replay":
                bool pair=q.Action is "physics" or "compare";
                var options=q.Options;
                Sweep? series=q.Action=="sweep"?q.Sweep??throw new Fault("SERIES","sweep","Brak serii."):null;
                if(pair)series=q.Sweep;
                if(q.Action=="replay" || pair && q.Id!="")
                {
                    var saved=p.Trials.SingleOrDefault(t=>t.Id==q.Id)??throw new Fault("TRIAL","id","Brak próby.");
                    Data.Check(saved.Model is Data.Model or Physics.Model,"MODEL","model","Inna wersja modelu.");
                    if(saved.Model==Physics.Model)
                    {
                        pair=true;
                        if(q.Action=="replay" || options==null)
                            options=saved.Result.GetProperty("options").Deserialize<PhysicsOptions>(Data.Json);
                    }
                    series=q.Action=="replay"?saved.Sweep:series??saved.Sweep;
                    spec=saved.Spec;
                }
                object result=pair?Physics.Compare(spec,options??new(),series,cancel):
                    series==null?Bench.Evaluate(spec):Bench.Series(spec,series,cancel);
                if(q.Action is "replay" or "physics") return result;
                var trial=new Trial(Data.Id(),DateTimeOffset.UtcNow,spec,series,
                    JsonSerializer.SerializeToElement(result,Data.Json),pair?Physics.Model:Data.Model);
                p.Trials.Add(trial);
                return trial;
            default:
                var output = p.Settlement(q);
                if (q.DryRun && Writes(q)) p.CheckSettlements();
                return output;
        }
    }
}
