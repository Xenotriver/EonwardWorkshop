using Sim.Hardware;

namespace Workshop;

public record Stage(string Name,string Engine,int Count,string Fuel,double DiameterM,double HeightM,
    double StructureKg,double CapacityKg,double FuelKg,double ReservePct,double LimitS,double AltitudeKm,
    double JoinM,double JointKg,
    [property:System.Text.Json.Serialization.JsonIgnore(Condition=System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull)]
    int[]? Rings=null);
public record Rocket(string Id,string Name,Stage[] Stages,string? PayloadKey=null,string Mount="A",
    double BayM=3,double BayHeightM=6,double AdapterKg=120,double FairingKg=0,double InstrumentKg=0,
    double TargetDv=7000,double MinTwr=1,PhysicsOptions? Options=null);
public record StageResult(string Name,double DryKg,double FuelKg,double ReserveKg,double CarriedKg,
    double StartKg,double EndKg,double LeftKg,double ThrustKn,double Flow,double Isp,double Twr,
    double TankS,double BurnS,double DeltaV,double Reliability);
public record Flight(double StartKg,double DryKg,double FuelKg,double Twr,double ThrustKn,
    double DeltaV,double BurnS,double? CapacityKg,double Reliability,StageResult[] Stages,
    bool BudgetOk);
public record RocketReport(Rocket Design,double PayloadKg,CargoReport? Payload,Flight? W2,Flight? W25,
    Note[] Notes,Dictionary<string,int> Parts,string OrbitStatus="NOT_SIMULATED",
    string Baseline=Data.Model,string Candidate=Physics.Model)
{
    public double[] RequiredDiametersM {get;init;}=[];
    public bool Valid=>Notes.All(x=>!x.Error)&&(W2!=null||W25!=null);
}

public static class Launch
{
    const double G=9.80665;
    public static void Check(Rocket r)
    {
        Data.Check(r is {Name.Length:>0 and <=100,Stages.Length:>=1 and <=12,Mount:"A" or "B"}
            &&Guid.TryParseExact(r.Id,"N",out _) && r.BayM is >0 and <=100 && r.BayHeightM is >0 and <=200
            && r.AdapterKg is >=0 and <=1e7 && r.FairingKg is >=0 and <=1e7 && r.InstrumentKg is >=0 and <=1e7
            && r.TargetDv is >=0 and <=1e6 && r.MinTwr is >=1 and <=100,
            "ROCKET","rocket","Podaj nazwę, 1–12 stopni, prawidłowe mocowanie i wymiary. Minimalne TWR ≥ 1.");
        r.Options?.Validate();
        for(int i=0;i<r.Stages.Length;i++)
        {
            var s=r.Stages[i];
            Data.Check(s is {Name.Length:>0 and <=60,Engine.Length:>0,Fuel.Length:>0,Count:>=1 and <=64,
                DiameterM:>0 and <=100,HeightM:>0 and <=500,JoinM:>0 and <=100,JointKg:>=0 and <=1e7,
                StructureKg:>0 and <=1e8,CapacityKg:>0 and <=1e9,FuelKg:>0 and <=1e9,
                ReservePct:>=0 and <100,LimitS:>0 and <=1e6,AltitudeKm:>=0 and <=100},
                "STAGE","stage"+i,$"Stopień {i+1} · sprawdź nazwę, silnik, dodatnie wymiary, masę, czas i rezerwę.");
            Data.Check(s.Rings==null || DesignLimits.ValidRings(s.Rings) && s.Rings.Sum()==s.Count,
                "CLUSTER","stage"+i,"Liczba jednostek w pierścieniach musi odpowiadać liczbie jednostek stopnia.");
        }
    }

    public static RocketReport Analyze(Project project,Rocket r)
    {
        Check(r);
        var notes=new List<Note>();
        var demand=new Dictionary<string,int>();
        var engines=new List<Pair>();
        CargoReport? cargo=null;
        if(r.PayloadKey is string key)
        {
            var rev=project.FindBuild(key);
            var payload=rev.Payload??throw new Fault("PAYLOAD","payloadKey","Wybierz rewizję ładunku.");
            cargo=Payloads.Assess(payload,rev.Profile);
            demand[key]=1;
            if(!cargo.Valid)notes.Add(new("PAYLOAD","payloadKey","Niepoprawny ładunek.",true));
            if(payload.Mount!=r.Mount)notes.Add(new("MOUNT","mount","Niezgodne mocowanie ładunku.",true));
            if(cargo.WidthM>r.BayM)notes.Add(new("WIDTH","bayM","Ładunek jest za szeroki.",true));
            if(cargo.HeightM>r.BayHeightM)notes.Add(new("HEIGHT","bayHeightM","Ładunek jest za wysoki.",true));
        }
        double payloadKg=cargo?.LaunchKg??0;
        var count=r.Stages.Length;
        var solid=new bool[count];
        var diameters=new double[count];
        for(int i=0;i<count;i++)
        {
            var s=r.Stages[i];
            void Flag(string code,string text,bool error=true)=>notes.Add(new(code,"stage"+i,s.Name+" · "+text,error));
            demand[s.Engine]=demand.GetValueOrDefault(s.Engine)+s.Count;
            var spec=project.Find(s.Engine).Spec;
            var d=spec.Design;
            solid[i]=d.Architecture==EngineArchitecture.SolidMotor;
            if(s.Fuel!=d.PropellantId)Flag("FUEL","Niezgodne paliwo silnika i zbiornika.");
            if(!solid[i]&&s.FuelKg>s.CapacityKg)Flag("TANK","Za dużo paliwa w zbiorniku.");
            if(i+1<count && Math.Abs(s.JoinM-r.Stages[i+1].DiameterM)>.001)
                Flag("JOINT","Średnica górnego złącza nie pasuje do kolejnego stopnia.");
            if(i+1==count&&s.JoinM+.001<r.BayM)Flag("ADAPTER","Adapter jest szerszy niż górne złącze.");
            var width=Math.Max(d.ExitDiameterMm,solid[i]?d.GrainOuterDiameterMm:d.ChamberDiameterMm)/1000;
            // Older stages use the original area check. Explicit rings use their enclosing diameter.
            if(d.Cluster!=null || s.Rings!=null || d.ChamberCount>4)
                width*=spec.Visual is {Layout:3,Mount:0}?d.ChamberCount:DesignLimits.RingSpan([d.ChamberCount]);
            if(d.Cluster!=null)width*=DesignLimits.RingSpan(d.Cluster);
            var required=width*(s.Rings==null?Math.Sqrt(s.Count):DesignLimits.RingSpan(s.Rings));
            diameters[i]=Math.Ceiling((required-1e-9)*1000)/1000;
            if(required>s.DiameterM+.000001)Flag("CLUSTER",$"Silniki nie mieszczą się w przekroju stopnia. Wymagane Ø {diameters[i]:0.###} m.");
            var reference=spec with {Design=d with {TestAltitudeKm=s.AltitudeKm},Duration=0};
            var pair=Physics.Compare(reference,r.Options??new(),null,default).Points[0];
            engines.Add(pair);
            if(pair.W2.Status=="lab")Flag("LAB","Ekstrapolacja LAB. Tylko produkcja Creative.",false);
            if(solid[i])Flag("GRAIN","Masa i spalanie ziarna pochodzą z silnika. Pominięto zewnętrzny zbiornik i rezerwę.",false);
            if(d.ThrustCurve!=null)Flag("CURVE","Bilans nominalny używa średniego przepływu i ciągu.",false);
        }
        Flight? Compute(bool candidate)
        {
            var model=candidate?"W2.5":"W2";
            var stages=new StageResult[count];
            double head=r.AdapterKg+r.FairingKg+r.InstrumentKg;
            double carried=payloadKg+head;
            for(int i=count-1;i>=0;i--)
            {
                var s=r.Stages[i];
                var m=candidate?engines[i].W25:engines[i].W2;
                if(m.Status=="invalid" || !(m.Flow>0) || !(m.ThrustKn>0))
                {
                    notes.Add(new("NO_RESULT","stage"+i,model+" · "+s.Name+" · "+(m.Notes.FirstOrDefault(x=>x.Error)?.Message??"Brak ciągu.")));
                    return null;
                }
                var dry=s.StructureKg+s.JointKg+s.Count*m.MassKg!.Value;
                var flow=m.Flow.Value*s.Count;
                var thrust=m.ThrustKn.Value*s.Count;
                var fuel=solid[i]?engines[i].W2.Flow!.Value*engines[i].W2.BurnTimeS!.Value*s.Count:s.FuelKg;
                double reserve=solid[i]?0:fuel*s.ReservePct/100;
                var tank=(fuel-reserve)/flow;
                var time=Math.Min(tank,s.LimitS);
                var left=Math.Max(reserve,fuel-time*flow);
                var start=carried+dry+fuel;
                var end=carried+dry+left;
                if(tank>s.LimitS+1e-6)notes.Add(new("CUTOFF","stage"+i,
                    $"{model} · {s.Name} · limit czasu, dodatkowa pozostałość {left-reserve:0.#} kg."));
                if(m.Loads is {Delivery:<1}) notes.Add(new("SUPPLY","stage"+i,model+" · "+s.Name+" · zasilanie ogranicza ciąg."));
                stages[i]=new(s.Name,dry,fuel,reserve,carried,start,end,left,thrust,flow,m.Isp!.Value,
                    thrust*1000/(start*G),tank,time,thrust*1000/flow*Math.Log(start/end),Math.Pow(m.Reliability!.Value,s.Count));
                carried=start;
            }
            // Reachable mass for this *declared ideal budget*. Only first-stage liftoff is tested.
            double Dv(double mass)=>stages.Sum(t=>t.ThrustKn*1000/t.Flow*
                Math.Log((t.StartKg-payloadKg+mass)/(t.EndKg-payloadKg+mass)));
            double upper=stages[0].ThrustKn*1000/(G*r.MinTwr)-(carried-payloadKg);
            double? capacity=null;
            if(upper>=0 && Dv(0)>=r.TargetDv)
            {
                double lower=0;
                for(int k=0;k<64&&upper-lower>.01;k++)
                {
                    var mid=(upper+lower)*.5;
                    if(Dv(mid)>=r.TargetDv)lower=mid;else upper=mid;
                }
                capacity=lower;
            }
            var dv=stages.Sum(t=>t.DeltaV);
            var fits=dv>=r.TargetDv&&stages[0].Twr>=r.MinTwr;
            if(!fits)notes.Add(new(capacity==null?"BUDGET":"OVERWEIGHT","payloadKey",model+
                (capacity==null?" · nawet bez ładunku brak wymaganego Δv lub TWR.":" · za ciężki ładunek dla wymaganego Δv lub TWR.")));
            return new(carried,head+stages.Sum(t=>t.DryKg),stages.Sum(t=>t.FuelKg),stages[0].Twr,
                stages[0].ThrustKn,dv,stages.Sum(t=>t.BurnS),capacity,stages.Aggregate(1d,(a,t)=>a*t.Reliability),stages,fits);
        }
        var bad=notes.Any(n=>n.Error&&n.Field.StartsWith("stage"));
        var a=bad?null:Compute(false);
        var b=bad?null:Compute(true);
        return new(r,payloadKg,cargo,a,b,notes.ToArray(),demand){RequiredDiametersM=diameters};
    }
}
