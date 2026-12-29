using Sim.Hardware;
using Sim.Time;

namespace Workshop;

// Dimensionless gameplay scores, not measurements of temperature, acoustics or pump power.
public record LoadReport(double Mixing, double Acoustic, double Heat, double Stress, double Wear,
    double Injection, double Demand, double Available, double Feed, double FlowFactor, double ThrustFactor,
    double Exhaust, double Delivery)
{
    static double Unit(double x)=>Math.Clamp(x,0,1);
    static double Sq(double x)=>x*x;
    public static LoadReport Measure(EngineDesign d,EnginePerformance p,Geometry? g,PhysicsOptions o)
    {
        bool pump=d.Architecture==EngineArchitecture.TurbopumpOpenExhaust;
        double pressure=g==null?p.ChamberPressureBar:d.ChamberPressureBar;
        var diameter=g==null?d.GrainOuterDiameterMm:d.ChamberDiameterMm;
        double mixing=0, acoustic=0, demand=0, available=0, feed=0, injection=0, correction=1;
        if(g!=null)
        {
            var fuel=HardwareCatalogue.GetLiquid(d.PropellantId);
            var ratio=d.InjectorPressureDropBar/pressure;
            injection=Unit((.22-ratio)/.22)+Unit((ratio-.45)/.5);
            // Remove the baseline's cylinder-only L* efficiency before applying the full-volume factor.
            double Efficiency(double length)=>.99-.12*Unit(Math.Abs(Math.Log(length/fuel.OptimalLStarM))/Math.Log(3));
            correction=Efficiency(g.LStarM)/Efficiency(p.CharacteristicLengthM);
            var broad=Unit((.62-g.Aspect)/.62);
            var contraction=Unit((g.Contraction-5)/16);
            acoustic=Unit(.65*broad+.35*contraction);
            mixing=Unit(.54*Sq(broad)+.24*contraction+.14*injection+.08*Unit((g.Aspect-4)/5));
            var limit=pump?fuel.MaxPumpPcBar:fuel.MaxPressureFedPcBar;
            demand=100*(.48*pressure/limit+.31*Math.Sqrt(p.MassFlowKgS/230)+
                .10*ratio/.2+.035*(d.ChamberCount-1));
            available=o.Supply*(pump?.8+.004*d.PumpMarginPercent:1);
            feed=Unit(.64*Unit((demand/available-.72)/.8)+.22*Unit(pressure/limit-.9)
                +(pump?.14*Unit((25-d.PumpMarginPercent)/25):0));
        }
        var delivery=demand<=available?1:Math.Max(.28,available/demand);
        var flow=delivery/correction;
        var thrust=delivery*(1-.18*mixing)*(1-.05*feed);
        var cooling=o.Cooling switch {"enhanced"=>.64,"jacket"=>1,_=>1.65};
        var strength=o.Material switch {"light"=>.78,"reinforced"=>1.32,_=>1};
        var wear=1-Math.Exp(-o.PriorStarts/30.0);
        var intensity=Math.Sqrt(pressure/45)*Math.Sqrt(delivery);
        var duration=p.BurnTimeS/flow;
        var heat=Unit(cooling*intensity*(1-Math.Exp(-duration/90))*(1+.35*wear)/strength);
        var stress=Unit((pressure/90)*Math.Sqrt(diameter/700)*(1+.4*wear)/strength);
        var exhaust=Unit((p.ExpansionRatio-18)/100)+Unit((d.ExitDiameterMm-d.ThroatDiameterMm)/d.NozzleLengthMm-1.1);
        return new(mixing,acoustic,heat,stress,wear,injection,demand,available,feed,flow,thrust,Unit(exhaust),delivery);
    }
}

public record Risk(string Code,string Label,bool Shared,double Exposure,bool Progressive=false);
public record Firing(string Outcome,double? EventTimeS,string? Cause,int? Chamber,
    EngineTestSample[] Samples,double Impulse);

public static class FailureModel
{
    // One competing-risk draw for the first incident. Independent local exposures add per chamber.
    public static Risk[] Risks(EngineDesign d,LoadReport l)
    {
        var n=d.ChamberCount;
        var curve=EngineCurve.Metrics(d.ThrustCurve);
        var list=new List<Risk>
        {
            new("SYSTEM","Sterowanie i rozwój",true,.016+.09*d.DevelopmentPace+.05*curve.Swing),
            new("THERMAL","Przegrzanie",false,n*.18*l.Heat*l.Heat,true),
            new("STRUCTURE","Obciążenie płaszcza",false,n*.13*l.Stress*l.Stress),
            new("FATIGUE","Zużycie",false,n*.08*l.Wear,true),
            new("NOZZLE","Obciążenie dyszy",false,n*.07*l.Exhaust)
        };
        if(d.Architecture!=EngineArchitecture.SolidMotor)
        {
            list.Add(new("FEED","Układ zasilania",true,.24*l.Feed*l.Feed+.007*(n-1)));
            list.Add(new("INJECTOR","Wtrysk",false,n*.16*l.Injection*l.Injection));
            list.Add(new("MIXING","Nierównomierność spalania",false,n*.13*l.Mixing));
            list.Add(new("TRANSVERSE","Oscylacje poprzeczne",false,n*.1*l.Acoustic*l.Acoustic));
        }
        return list.ToArray();
    }

    public static double Integral(EngineTestSample[] samples)
    {
        if(samples.Length==0)return 0;
        double area=0, lastTime=0, lastThrust=samples[0].ThrustN;
        foreach(var sample in samples)
        {
            area+=(sample.ThrustN+lastThrust)*.5*(sample.TimeS-lastTime);
            lastTime=sample.TimeS;
            lastThrust=sample.ThrustN;
        }
        return area/1000;
    }

    public static Firing Run(EngineDesign d,EnginePerformance p,Blueprint spec,LoadReport load,Risk[] risks)
    {
        var random=new DeterministicRandom(DeterministicRandom.SeedFrom((ulong)spec.Seed));
        double full=p.BurnTimeS/load.FlowFactor;
        double end=spec.Duration>0?Math.Min(full,spec.Duration):full;
        var linear=risks.Where(r=>!r.Progressive).Sum(r=>r.Exposure);
        var growing=risks.Where(r=>r.Progressive).Sum(r=>r.Exposure);
        // H(x)=linear*x+growing*x², x is elapsed fraction of the full burn. Use
        // the same first random draw as W2 and a stable inverse even for growing=0.
        var threshold=-Math.Log(1-random.NextDouble());
        var x=2*threshold/(linear+Math.Sqrt(linear*linear+4*growing*threshold));
        double onset=x*full;
        double? eventTime=null;
        Risk? cause=null;
        int? chamber=null;
        bool shutdown=false;
        double loss=0;
        string outcome="Nominal";
        if(onset<=end)
        {
            eventTime=onset;
            var choice=random.NextDouble()*(linear+2*x*growing);
            foreach(var risk in risks)
            {
                choice-=risk.Exposure*(risk.Progressive?2*x:1);
                if(choice<=0){cause=risk;break;}
            }
            cause??=risks[^1];
            if(!cause.Shared) chamber=1+(int)(random.NextDouble()*d.ChamberCount*d.EngineCount);
            shutdown=random.NextDouble()<Math.Min(.85,.08+cause.Exposure/d.EngineCount*.75+.18*load.Wear);
            loss=(shutdown?1:.15+.55*random.NextDouble())/(cause.Shared?1:d.ChamberCount)/d.EngineCount;
            outcome=shutdown ? (d.ChamberCount>1 && !cause.Shared?"ChamberOut":d.EngineCount>1?"EngineOut":"Shutdown") : "Degraded";
        }
        var times=new SortedSet<double>{0,end};
        for(int i=1;i<128;i++) if(full*i/128<end) times.Add(full*i/128);
        foreach(var s in p.BurnCurve)
        {
            var t=s.TimeS/load.FlowFactor;
            if(t>0 && t<end)times.Add(t);
        }
        var ramp=full*(cause?.Progressive==true ? .12 : .035);
        if(cause!=null)
        {
            ramp=Math.Min(ramp,full-onset);
            times.Add(onset);
            times.Add(Math.Min(end,onset+ramp));
        }
        var samples=new List<EngineTestSample>();
        foreach(var t in times)
        {
            var reference=EngineTestRunner.SampleAt(p,EngineTestOutcome.Nominal,-1,t*load.FlowFactor);
            double progress=ramp==0 ? (t>=onset ? 1 : 0) : Math.Clamp((t-onset)/ramp,0,1);
            if(t>=onset+ramp) progress=1;
            var decay=1-loss*progress*progress*(3-2*progress);
            var thermal=1-.075*load.Heat*Math.Pow(t/full,2)-.035*load.Wear*t/full;
            var factor=decay*thermal;
            var thrust=reference.ThrustN*load.ThrustFactor*factor;
            var isp=reference.SpecificImpulseS*load.ThrustFactor/load.FlowFactor*thermal*(shutdown?1:decay);
            samples.Add(new(t,reference.ChamberPressureBar*load.Delivery*decay,thrust,
                thrust<=0?0:isp,cause!=null && t>=onset));
        }
        var curve=samples.ToArray();
        return new(outcome,eventTime,cause?.Code,chamber,curve,Integral(curve));
    }
}
