using Sim.Time;

namespace Workshop;

public record Payload(string Id,string Name,string Main="comms",string Extra="",string Orbit="LEO",
    int Months=12,int Margin=15,int Seed=42,string Mount="A",double MassKg=100,double WidthM=.8,
    double HeightM=1,Dictionary<string,string>? Parts=null,string[]? Locks=null);
public record Module(string Id,string Slot,string Label,double Kg,double Width,double Height,double Watts,
    double Capacity,string? Tech=null);
public record CargoReport(Payload Design,double DryKg,double LaunchKg,double WidthM,double HeightM,
    double DeployedM,double AverageW,double PeakW,double SupplyW,double BatteryWh,double RequiredWh,
    Dictionary<string,double> Needs,string[] Reasons,Note[] Notes)
{
    public bool Valid=>Notes.All(x=>!x.Error);
}

public static class Payloads
{
    public static readonly Dictionary<string,string> Functions=new()
    {
        ["comms"]="Łączność",["tv"]="Telewizja",["photo"]="Obserwacja",["science"]="Badania",["weather"]="Meteorologia"
    };
    public static readonly Dictionary<string,string> Slots=new()
    {
        ["bus"]="Platforma",["radio"]="Antena",["sensor"]="Aparatura",["attitude"]="Orientacja",
        ["thermal"]="Termika",["drive"]="Napęd",["solar"]="Panele",["battery"]="Akumulator"
    };
    // Small, intentionally discrete catalogue for the game. Capacity units depend on the slot.
    public static readonly Module[] Parts=[
        new("bus1","bus","Rama S",11,.48,.21,4,100),new("bus2","bus","Rama M",26,.86,.27,7,265),
        new("bus3","bus","Rama L",46,1.18,.32,10,700),
        new("dipole","radio","Dipol",3,.38,.09,8,1),new("array","radio","Szyk kierunkowy",8,.64,.15,18,3),
        new("dish","radio","Czasza",22,1.05,.26,35,7),
        new("relay","sensor","Transponder",9,.39,.19,13,1),new("multi","sensor","Moduł wielokanałowy",21,.68,.26,43,3),
        new("relay-b","sensor","Transponder B",9,.42,.18,12,1),new("multi-b","sensor","Moduł kompaktowy",21,.61,.31,42,3),
        new("lab","sensor","Zespół instrumentów",36,.89,.34,65,6),
        new("spin","attitude","Stabilizacja obrotowa",4,.36,.1,3,1),new("wheel","attitude","Koła reakcyjne",12,.52,.16,15,3,"curve"),
        new("foil","thermal","Izolacja",3,.36,.06,0,85),new("cool","thermal","Radiator",9,.65,.1,4,300),
        new("off","drive","Bez napędu",0,0,0,0,0),new("gas","drive","Zimny gaz",10,.45,.17,3,1),
        new("motor","drive","Korekcja orbity",19,.72,.24,7,2,"pump"),
        new("wing1","solar","Skrzydła S",10,.49,.11,0,105),new("wing2","solar","Skrzydła M",23,.78,.17,0,260),
        new("wing3","solar","Skrzydła L",44,1,.25,0,550),
        new("cell1","battery","Bateria S",6,.34,.1,0,60),new("cell2","battery","Bateria M",14,.53,.15,0,165),
        new("cell3","battery","Bateria L",34,.75,.22,0,440)
    ];
    public static void Check(Payload c)
    {
        Data.Check(c is {Name.Length:>0 and <=100,Main:not null,Extra:not null}
            &&Guid.TryParseExact(c.Id,"N",out _) && c.Mount is "A" or "B"
            && c.Orbit is "LEO" or "MEO" or "GEO" && c.Months is >=1 and <=180 && c.Margin is >=0 and <=100
            && c.Seed>=0 && c.MassKg is >0 and <=2000000 && c.WidthM is >0 and <=100 && c.HeightM is >0 and <=200
            && (c.Main=="simple"||Functions.ContainsKey(c.Main))
            && (c.Extra==""||Functions.ContainsKey(c.Extra)) && c.Main!=c.Extra,
            "PAYLOAD","mission","Sprawdź nazwę, ID, dwie różne funkcje, orbitę i wymiary ładunku.");
        Data.Check((c.Parts??[]).All(p=>Parts.Any(m=>m.Slot==p.Key&&m.Id==p.Value))
            && (c.Locks??[]).All(s=>s!=null&&c.Parts?.ContainsKey(s)==true),
            "PART","parts","Nieznana część albo brak zablokowanego podzespołu.");
    }
    public static CargoReport Assess(Payload c,Profile profile)
    {
        Check(c);
        if(c.Main=="simple")return new(c,c.MassKg,c.MassKg,c.WidthM,c.HeightM,c.WidthM,0,0,0,0,0,new(),[],[]);
        var fitted=Parts.Where(m=>c.Parts?.GetValueOrDefault(m.Slot)==m.Id).ToArray();
        var mission=new[]{c.Main,c.Extra}.Where(x=>x!="").ToArray();
        var cost=mission.Sum(x=>x switch {"comms"=>1,"science"=>3,_=>2});
        var range=c.Orbit switch {"GEO"=>2,"MEO"=>1,_=>0};
        var dry=fitted.Sum(m=>m.Kg);
        var drive=fitted.FirstOrDefault(m=>m.Slot=="drive")?.Capacity??0;
        var wet=dry+drive*6;
        var average=fitted.Sum(m=>m.Watts)+cost*4;
        var peak=average+12*cost+range*8;
        var factor=1+c.Margin/100d;
        var energy=average*(range==0?.58:1.1)*factor;
        var needs=new Dictionary<string,double>{
            ["radio"]=mission.Sum(x=>x=="tv"?2:1)+range,["sensor"]=cost,
            ["attitude"]=mission.Any(x=>x is "photo" or "tv" or "weather")||range>0?2:1,
            ["drive"]=Math.Max(range,c.Months>36?1:0),["thermal"]=average,
            ["solar"]=peak*factor*(1+c.Months/600d),["battery"]=energy,["bus"]=wet*factor};
        List<Note> notes=[];List<string> reasons=[];
        foreach(var (slot,label) in Slots)
        {
            var part=fitted.FirstOrDefault(x=>x.Slot==slot);
            if(part==null){notes.Add(new("MISSING",slot,label+" · wybierz podzespół.",true));continue;}
            if(profile.Access?.Blocks("part:"+part.Id)==true)
                notes.Add(new("TECH",slot,"Profil W7 blokuje część „"+part.Label+"”.",true));
            if(part.Tech!=null&&!profile.Tech.Contains(part.Tech))
                notes.Add(new("TECH",slot,label+" wymaga technologii „"+Bench.Technologies[part.Tech]+"”.",true));
            var unit=slot switch {"solar" or "thermal"=>" W","battery"=>" Wh","bus"=>" kg",_=>" pkt"};
            var why=slot switch {"bus"=>"masa z zapasem","radio"=>"funkcje i orbita","sensor"=>"funkcje",
                "drive"=>"orbita i czas misji","solar"=>"szczyt, zapas i czas misji","battery"=>"praca w cieniu",
                "thermal"=>"średnie obciążenie",_=>"celowanie"};
            var reason=$"{label} · {why} · {needs[slot]:0.##} / {part.Capacity}{unit}";
            reasons.Add(reason);
            if(part.Capacity<needs[slot])notes.Add(new("CAPACITY",slot,reason,true));
        }
        // Axial stack. Each deck is inscribed in the transport cylinder. Include clearance.
        var width=fitted.Select(x=>x.Width).DefaultIfEmpty().Max()+.04;
        var height=fitted.Where(x=>x.Height>0).Sum(x=>x.Height+.02);
        double Cap(string slot)=>fitted.FirstOrDefault(m=>m.Slot==slot)?.Capacity??0;
        return new(c,dry,wet,width,height,width+Math.Sqrt(Cap("solar")/25),average,peak,Cap("solar"),
            Cap("battery"),energy,needs,reasons.ToArray(),notes.ToArray());
    }
    public static CargoReport Generate(Payload c,Profile profile,int limit)
    {
        Check(c);
        Data.Check(limit is >0 and <=10000,"LIMIT","limit","Limit prób 1–10 000.");
        if(c.Main=="simple")return Assess(c,profile);
        var locked=c.Locks??[];
        var set=locked.Distinct().ToDictionary(s=>s,s=>c.Parts![s]);
        var rng=new DeterministicRandom(DeterministicRandom.SeedFrom((ulong)c.Seed));
        // Check the bus before the power budget, then validate the final mass on the complete stack.
        var order=new[]{"radio","sensor","attitude","drive","bus","thermal","solar","battery"};
        var choices=order.ToDictionary(s=>s,s=>Parts.Where(m=>m.Slot==s&&(!locked.Contains(s)||m.Id==set[s]))
            .OrderBy(x=>x.Kg).ThenBy(_=>rng.NextDouble()).ToArray());
        var tries=0;
        var problems=new Dictionary<string,Note>();
        CargoReport? Search(int i)
        {
            if(i==order.Length){
                var complete=Assess(c with {Parts=new(set)},profile);
                foreach(var n in complete.Notes)problems[n.Field]=n;
                return complete;
            }
            var slot=order[i];
            foreach(var m in choices[slot])
            {
                foreach(var remaining in order.Skip(i+1).Except(locked))set.Remove(remaining);
                if(++tries>limit)throw new Fault("SEARCH_LIMIT",slot,"Wyczerpano limit generatora. Zwiększ limit prób.");
                set[slot]=m.Id;
                var partial=Assess(c with {Parts=set},profile);
                var error=partial.Notes.FirstOrDefault(x=>x.Field==slot);
                if(error!=null){
                    problems[slot]=error;
                    continue;
                }
                var answer=Search(i+1);
                if(answer?.Valid==true)return answer;
            }
            return null;
        }
        // A locked module stays present during partial evaluation. Recompute the final budgets on every leaf.
        var result=Search(0);
        if(result==null)
        {
            var reasons=problems.Values.Where(n=>locked.Contains(n.Field)||n.Code=="TECH").ToArray();
            if(reasons.Length==0)reasons=problems.Values.TakeLast(2).ToArray();
            throw new Fault("NO_SOLUTION",reasons.FirstOrDefault()?.Field??"parts",
                "Brak zgodnej konfiguracji. "+string.Join(" ",reasons.Select(n=>n.Message))+" Sprawdź blokady, profil i wymagania.");
        }
        return result;
    }
}
