using System.Text.Json;

namespace Workshop;

public record Build(string Key,int Number,Profile Profile,Payload? Payload,Rocket? Rocket)
{
    public string Name=>Payload?.Name??Rocket!.Name;
    public string Id=>Payload?.Id??Rocket!.Id;
}
public record Bundle(int Schema,string Kind,string Model,Build Item,Build[] Cargo,Package[] Engines);
public record Need(string Revision,string Name,int Units,int Available,int Take,int Make);
public record Draw(string Lot,int Units);
public partial class Project
{
    public List<Build> Builds {get;init;}=[];
    public Build FindBuild(string id)=>Builds.Find(x=>x.Key==id)??throw new Fault("BUILD","id","Brak rewizji rakiety lub ładunku.");
    public bool IsBuild(string id)=>Builds.Any(x=>x.Key==id);
    public void CheckBuild(Build b)
    {
        Data.Check(b!=null && (b.Payload!=null)!=(b.Rocket!=null),"KIND","build","Oczekiwano jednego projektu.");
        Bench.CheckProfile(b.Profile);
        if(b.Payload!=null)Payloads.Check(b.Payload);
        if(b.Rocket!=null)
        {
            Launch.Check(b.Rocket);
            foreach(var s in b.Rocket.Stages)Find(s.Engine);
            if(b.Rocket.PayloadKey is string key)
                Data.Check(FindBuild(key).Payload!=null,"PAYLOAD","payloadKey","Brak powiązanego ładunku.");
        }
        Data.Check(b.Number>0&&b.Key==b.Id+"-"+b.Number && !Library.Any(r=>r.Spec.Id==b.Id)
            && !Builds.Any(x=>x.Id==b.Id && (x.Payload==null)!=(b.Payload==null)),
            "BUILD","key","Niepoprawny identyfikator lub rodzaj rewizji.");
    }
    public Build AddBuild(Build b)
    {
        CheckBuild(b);
        var known=Builds.Find(x=>x.Key==b.Key);
        Data.Check(known==null||Data.Encode(known)==Data.Encode(b),"CONFLICT","key","Istnieje inna zawartość tej rewizji.");
        if(known!=null)return known;
        var profile=Profiles.Find(x=>x.Id==b.Profile.Id);
        Data.Check(profile==null||Data.Encode(profile)==Data.Encode(b.Profile),"CONFLICT","profile","Kolizja profilu.");
        if(b.Payload!=null)
        {
            var a=Payloads.Assess(b.Payload,b.Profile);
            Data.Check(a.Valid,"PAYLOAD","parts",string.Join(" ",a.Notes.Select(x=>x.Message)));
        }
        if(b.Rocket!=null)
        {
            var a=Launch.Analyze(this,b.Rocket);
            Data.Check(a.Valid,"ROCKET","stages",string.Join(" ",a.Notes.Select(x=>x.Message)));
        }
        if(profile==null)Profiles.Add(b.Profile);
        Builds.Add(b);
        Schema=2;
        return b;
    }
    public Build SaveBuild(Request q)
    {
        Data.Check((q.Rocket!=null)!=(q.Payload!=null),"BUILD","design","Wybierz rakietę lub ładunek.");
        var id=q.Rocket?.Id??q.Payload!.Id;
        int n=Builds.Where(b=>b.Id==id).Select(x=>x.Number).DefaultIfEmpty().Max()+1;
        return AddBuild(new(id+"-"+n,n,Draft.Profile,q.Payload,q.Rocket));
    }

    public const string AssemblyModel="Workshop/W4.1+"+Physics.Model;
    public Bundle Pack(Build b)=>new(1,b.Payload!=null?"payload":"rocket",AssemblyModel,b,
        b.Rocket?.PayloadKey is string k?[FindBuild(k)]:[],
        b.Rocket?.Stages.Select(s=>s.Engine).Distinct().Select(k=>Export(Find(k))).ToArray()??[]);
    public Build Unpack(Bundle pack)
    {
        Data.Check(pack is {Schema:1,Model:AssemblyModel,Item:not null,Cargo:not null,Engines:not null} &&
            pack.Kind==(pack.Item.Payload!=null?"payload":"rocket"),"BUNDLE","bundle","Niezgodny rodzaj lub model paczki.");
        foreach(var p in pack.Engines)Import(p);
        foreach(var b in pack.Cargo){
            Data.Check(b?.Payload!=null,"DEPENDENCY","cargo","Oczekiwano ładunku.");
            AddBuild(b);
        }
        var result=AddBuild(pack.Item);
        var expected=Pack(result);
        Data.Check(expected.Engines.Select(x=>x.Item.Key).Order().SequenceEqual(pack.Engines.Select(x=>x.Item.Key).Order())
            &&expected.Cargo.Select(x=>x.Key).Order().SequenceEqual(pack.Cargo.Select(x=>x.Key).Order()),
            "DEPENDENCY","bundle","Niekompletna lub nadmiarowa lista części.");
        return result;
    }

    public Quote EstimateBuild(Build item,Request q)
    {
        Data.Check(q.Units is >0 and <=10000&&q.Source is "stock" or "fill" or "build"&&q.Seed>=0&&
            q.Mode is "Instant" or "Simulation" or "Creative"&&q.Factory is "A" or "B"&&q.Grade is "standard" or "premium",
            "ORDER","units","Sprawdź liczbę sztuk, tryb, zakład i źródło części.");
        List<string> blocks=[];
        List<Need> bill=[];
        var creative=q.Mode=="Creative";
        double metalBase;
        long extras=0,materials=0;
        int extraTime=0;
        if(item.Payload is Payload c)
        {
            var report=Payloads.Assess(c,Draft.Profile);
            metalBase=report.LaunchKg/12;
            if(!creative)blocks.AddRange(report.Notes.Where(x=>x.Error).Select(n=>n.Message));
        }
        else
        {
            var r=item.Rocket!;
            var report=Launch.Analyze(this,r);
            metalBase=(r.Stages.Sum(s=>s.StructureKg+s.JointKg)+r.AdapterKg+r.FairingKg+r.InstrumentKg)/120;
            if(!creative&&report.Notes.Any(n=>n.Code=="LAB"))blocks.Add("Stopień LAB wymaga Creative.");
            foreach(var (key,count) in report.Parts)
            {
                var wanted=checked(count*q.Units);
                var available=Lots.Where(l=>l.Revision==key&&l.Ready<=Clock).Sum(l=>l.Free);
                var take=q.Source=="build"?0:Math.Min(wanted,available);
                var missing=wanted-take;
                var name=IsBuild(key)?FindBuild(key).Name:Find(key).Spec.Name;
                bill.Add(new(key,name,wanted,available,take,q.Source=="stock"?0:missing));
                if(missing==0)continue;
                if(q.Source=="stock"){blocks.Add($"{name} · brakuje {missing} szt.");continue;}
                if(missing>10000){blocks.Add($"{name} · zleć mniejszą partię (limit 10 000 części).");continue;}
                var request=q with {Id=key,Units=missing};
                var sub=IsBuild(key)?EstimateBuild(FindBuild(key),request):Estimate(Find(key),request);
                blocks.AddRange(sub.Blockers.Select(x=>name+" · "+x));
                extras=checked(extras+sub.Credits);materials=checked(materials+sub.Metal);
                extraTime=checked(extraTime+sub.Hours);
            }
        }
        var metal=(long)Math.Max(1,Math.Ceiling(metalBase));
        var price=(long)Math.Ceiling((5000+metal*400)*(q.Factory=="B"?1.15:1)*(q.Grade=="premium"?1.25:1));
        var credits=creative?0:checked(price*q.Units+extras);
        var total=creative?0:checked(metal*q.Units+materials);
        if(credits>Credits)blocks.Add("Brak kredytów.");
        if(total>Metal)blocks.Add("Brak metalu.");
        var hours=checked(extraTime+(int)Math.Ceiling(Math.Clamp(metal,1,1000)*q.Units*(q.Factory=="B"?.75:1)*(q.Grade=="premium"?1.2:1)));
        var quality=Math.Round(88+(q.Grade=="premium"?6:0)+new Sim.Time.DeterministicRandom((ulong)q.Seed).NextDouble()*6,2);
        return new(q.Units,q.Mode,q.Factory,q.Grade,q.Seed,price,metal,credits,total,hours,quality,true,blocks.Distinct().ToArray(),bill.ToArray());
    }
    public void Assign(Draw d,int sign)
    {
        var i=Lots.FindIndex(l=>l.Id==d.Lot);
        Data.Check(i>=0,"STOCK","lot","Brak partii źródłowej.");
        var l=Lots[i];
        Lots[i]=l with {Used=checked(l.Used+sign*d.Units)};
    }
    public Lot MakeBuild(Build item,Request q)
    {
        var order=EstimateBuild(item,q);
        Data.Check(order.Blockers.Length==0,"BLOCKED","order",string.Join(" ",order.Blockers));
        List<Draw> draws=[];
        foreach(var line in order.Bill!)
        {
            var remaining=line.Take;
            foreach(var l in Lots.Where(l=>l.Revision==line.Revision&&l.Ready<=Clock&&l.Free>0))
            {
                var n=Math.Min(l.Free,remaining);
                if(n==0)break;
                draws.Add(new(l.Id,n));remaining-=n;
            }
            Data.Check(remaining==0,"STOCK","bill","Zmieniła się dostępność części.");
        }
        foreach(var d in draws)Assign(d,1);
        var ready=q.Mode=="Simulation"?checked(Math.Max(Clock,Lots.Where(l=>l.Order.Factory==q.Factory)
            .Select(l=>l.Ready).DefaultIfEmpty().Max())+order.Hours):Clock;
        Credits-=order.Credits;Metal-=order.Metal;
        var batch=new Lot(Data.Id(),item.Key,order,ready,Draws:draws.ToArray());
        Lots.Add(batch);
        return batch;
    }
}
