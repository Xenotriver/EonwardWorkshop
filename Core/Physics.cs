using Sim.Hardware;

namespace Workshop;

// One comparison is a non-destructive experiment. Baseline design and production data stay in W2.
public record PhysicsOptions(string Material="standard", string Cooling="jacket",
    int PriorStarts=0, double Supply=100)
{
    public void Validate() => Data.Check(Material is "standard" or "reinforced" or "light"
        && Cooling is "passive" or "jacket" or "enhanced"
        && PriorStarts is >=0 and <=1000 && Supply is >=10 and <=300,
        "PHYSICS_OPTIONS","options","Sprawdź materiał, chłodzenie, historię uruchomień (0–1000) i wydajność zasilania (10–300).");
}

public record Geometry(double CylinderMm, double TaperMm, double CylinderLitres,
    double TaperLitres, double LStarM, double Aspect, double Contraction);
public record MassBudget(double ShellKg, double TaperKg, double NozzlesKg,
    double HeadsKg, double SupplyKg, double CoolingKg, double MountKg)
{
    public double TotalKg => ShellKg+TaperKg+NozzlesKg+HeadsKg+SupplyKg+CoolingKg+MountKg;
}
public record ModelLine(double? ThrustKn, double? Isp, double? Flow, double? BurnTimeS,
    double? MassKg, double? Reliability, double? LStarM, string? Outcome, double? EventTimeS,
    string? Cause, int? Chamber, string Status, Note[] Notes,
    EngineTestSample[]? Samples=null, Geometry? Geometry=null, MassBudget? Mass=null,
    LoadReport? Loads=null, Risk[]? Risks=null, double? ObservedImpulseKnS=null)
{
    public static ModelLine Gap(Note[] notes) => new(null,null,null,null,null,null,null,
        null,null,null,null,"invalid",notes);
}
public record SingleInput(EngineDesign Requested, EngineDesign Game, EngineDesign? Applied, NozzleContour? Contour);
public record Pair(double? Value, ModelLine W2, ModelLine W25, double? Game, double? Applied);
public record Comparison(PhysicsOptions Options, Pair[] Points, SingleInput? Input=null, string Baseline=Data.Model,
    string Candidate=Physics.Model);

public static class Physics
{
    public const string Model="Workshop/W2.5.1+"+Data.Model;
    public const double TaperRatio=.43;

    // Reproducible game fixture, separate from historical presets and the user's draft.
    public static Blueprint Example => new("00000000000000000000000000000250","4 × 763 × 114 mm",
        1969,"Workshop",null,new EngineDesign
        {
            Architecture=EngineArchitecture.TurbopumpOpenExhaust,PropellantId="lox-kerosene",
            ChamberCount=4, ChamberDiameterMm=763, ChamberLengthMm=114, ChamberPressureBar=31.8,
            ThroatDiameterMm=186, ExitDiameterMm=400, NozzleLengthMm=469, Nozzle=NozzleType.Bell,
            TestAltitudeKm=.4, TestPropellantMassKg=9000, InjectorPressureDropBar=3.8,
            PumpMarginPercent=100, DevelopmentPace=.5, Quality=EngineQuality.Accurate
        },Bench.Late,new("Workshop W2.5"));

    public static Comparison Compare(Blueprint spec, PhysicsOptions options, Sweep? sweep, CancellationToken token)
    {
        options.Validate();
        if(sweep==null)
        {
            var raw=Bench.Evaluate(spec);
            return new(options,[CompareOne(spec,raw,null,null,null)],
                new(raw.Requested,raw.Game,raw.Applied,raw.Performance?.Contour));
        }
        var property=Bench.SeriesProperty(sweep);
        var points=new List<Pair>();
        foreach(var value in sweep.Values)
        {
            token.ThrowIfCancellationRequested();
            var design=spec.Design with {};
            property.SetValue(design,value);
            var input=spec with {Design=design};
            var raw=Bench.Evaluate(input);
            points.Add(CompareOne(input,raw,value,(double?)property.GetValue(raw.Game),
                raw.Applied==null?null:(double?)property.GetValue(raw.Applied)));
        }
        return new(options,points.ToArray());

        Pair CompareOne(Blueprint input,Report raw,double? x,double? game,double? applied)
        {
            if(!raw.Valid)
            {
                var invalid=ModelLine.Gap(raw.Notes.ToArray());
                return new(x,invalid,invalid,game,applied);
            }
            var p=raw.Performance!;
            var d=raw.Applied!;
            bool solid=d.Architecture==EngineArchitecture.SolidMotor;
            var old=new ModelLine(p.ThrustN/1000,p.SpecificImpulseS,p.MassFlowKgS,p.BurnTimeS,p.DryMassKg,
                p.Reliability,solid?null:p.CharacteristicLengthM,raw.Outcome?.ToString(),raw.EventTimeS,null,null,
                raw.Experimental?"lab":"ok",raw.Notes.ToArray(),x==null?raw.Samples:null,
                ObservedImpulseKnS:FailureModel.Integral(raw.Samples));
            try
            {
                var candidate=Candidate(input,raw,options,x==null);
                _=Data.Encode(candidate);
                return new(x,old,candidate,game,applied);
            }
            catch(Exception e) when (e is ArithmeticException or ArgumentException)
            {
                return new(x,old,ModelLine.Gap([new("NUMERIC","design","W2.5 nie uzyskał skończonego wyniku.",true)]),game,applied);
            }
        }
    }

    static Geometry? Shape(EngineDesign d)
    {
        if(d.Architecture==EngineArchitecture.SolidMotor) return null;
        double diameter=d.ChamberDiameterMm, throat=d.ThroatDiameterMm;
        double taper=TaperRatio*(diameter-throat);
        double face=Math.PI*diameter*diameter/4, area=Math.PI*throat*throat/4;
        double cone=Math.PI*taper*(diameter*diameter+diameter*throat+throat*throat)/12;
        var length=d.ChamberMode==ChamberSizingMode.Dimensions ? d.ChamberLengthMm :
            (d.TargetLStarM*1000*area-cone)/face;
        return new(length,taper,face*length/1e6,cone/1e6,(face*length+cone)/area/1000,
            length/diameter,face/area);
    }

    static MassBudget Weigh(EngineDesign d,EnginePerformance p,Geometry? g,PhysicsOptions o)
    {
        // Game estimates. Surface areas in m², thickness in m and density in kg/m³.
        var n=d.ChamberCount;
        var diameter=(g==null?d.GrainOuterDiameterMm:d.ChamberDiameterMm)/1000;
        var length=(g?.CylinderMm??d.GrainLengthMm)/1000;
        var throat=d.ThroatDiameterMm/1000;
        var material=o.Material switch {"light"=>.79,"reinforced"=>1.23,_=>1};
        var pressure=g==null?p.ChamberPressureBar:d.ChamberPressureBar;
        var thickness=Math.Clamp(diameter*pressure*.00074,.0015,.02);
        var sheet=thickness*7850*material;
        double Frustum(double a,double b,double h)=>Math.PI*(a+b)/2*Math.Sqrt(h*h+(a-b)*(a-b)/4);
        var shell=n*Math.PI*diameter*length*sheet;
        var taper=g==null?0:n*Frustum(diameter,throat,g.TaperMm/1000)*sheet;
        var nozzle=n*Frustum(d.ExitDiameterMm/1000,throat,d.NozzleLengthMm/1000)*7850*
            Math.Clamp(.0015+.000015*pressure,.0015,.006)*material;
        var heads=n*Math.PI*diameter*diameter/4*(18+sheet*.45);
        var supply=d.Architecture switch
        {
            EngineArchitecture.SolidMotor=>0,
            EngineArchitecture.PressureFed=>3+.025*p.MassFlowKgS,
            _=>(8+.35*pressure+.07*p.MassFlowKgS)*(1+d.PumpMarginPercent/200)*Math.Sqrt(o.Supply/100)
        };
        var cooling=(shell+taper+nozzle)*(o.Cooling switch {"enhanced"=>.24,"jacket"=>.12,_=>.02});
        return new(shell,taper,nozzle,heads,supply,cooling,4+3*(n-1));
    }

    static ModelLine Candidate(Blueprint spec,Report raw,PhysicsOptions o,bool details)
    {
        var d=raw.Applied!;
        var p=raw.Performance!;
        var g=Shape(d);
        // Keep shared range and technology messages. W2's step penalties are deliberately excluded.
        var notes=raw.Notes.Where(n=>n.Code is "TECH" or "EXTRAPOLATION" or "MODEL_FLOOR").ToList();
        if(g is { CylinderMm: <=0 })
        {
            notes.Add(new("LSTAR_UNREACHABLE","targetLStarM",
                "Część zbieżna wyczerpuje objętość zadaną przez L*. Brak miejsca na cylinder.",true));
            return ModelLine.Gap(notes.ToArray());
        }
        var engines=d.EngineCount;
        var unit=p with {MassFlowKgS=p.MassFlowKgS/engines};
        var mass=Weigh(d,unit,g,o);
        if(engines>1)mass=new(mass.ShellKg*engines,mass.TaperKg*engines,mass.NozzlesKg*engines,
            mass.HeadsKg*engines,mass.SupplyKg*engines,mass.CoolingKg*engines,mass.MountKg*engines);
        var loads=LoadReport.Measure(d,unit,g,o);
        var risks=FailureModel.Risks(d,loads);
        if(engines>1)risks=risks.Select(r=>r with {Exposure=r.Exposure*engines}).ToArray();
        double reliability=Math.Exp(-risks.Sum(r=>r.Exposure));
        var run=FailureModel.Run(d,p,spec,loads,risks);
        foreach(var r in risks.Where(r=>r.Exposure>=.065).OrderByDescending(r=>r.Exposure))
            notes.Add(new(r.Code,"risk",r.Label+" · "+(r.Shared?"układ wspólny":"ryzyko lokalne")));
        if(g!=null)
        {
            var pair=HardwareCatalogue.GetLiquid(d.PropellantId);
            if(g.LStarM<pair.MinLStarM || g.LStarM>pair.MaxLStarM)
                notes.Add(new("LSTAR_RANGE","geometry","L* z częścią zbieżną poza zakresem katalogu W2."));
        }
        if(loads.Demand>loads.Available)
            notes.Add(new("SUPPLY_LIMIT","supply","Zapotrzebowanie przekracza budżet zasilania. Przepływ i ciąg ograniczone."));
        if(g==null)
            notes.Add(new("SOLID_BASE","grain","Silnik stały zachowuje spalanie ziarna W2. W2.5 ocenia płaszcz, obciążenia i awarie."));
        return new(p.ThrustN*loads.ThrustFactor/1000,p.SpecificImpulseS*loads.ThrustFactor/loads.FlowFactor,
            p.MassFlowKgS*loads.FlowFactor,p.BurnTimeS/loads.FlowFactor,mass.TotalKg,reliability,g?.LStarM,
            run.Outcome,run.EventTimeS,run.Cause,run.Chamber,raw.Experimental?"lab":"ok",notes.ToArray(),
            details?run.Samples:null,g,details?mass:null,details?loads:null,details?risks:null,run.Impulse);
    }
}
