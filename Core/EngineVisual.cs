using Sim.Hardware;
using System.Text.Json.Serialization;

namespace Workshop;

// Unscaled Studio dimensions cover the Sim and LAB envelopes at 0.1–5× scale.
public record EngineVisual(string Id,int Nozzle,int Shape,int Propellant,int Layout,int Housing,
    int Mount,bool Compact,int Count,double Scale,double Diameter,double Height,double Exit,
    double Length,double Throat,double Curve,double Extension,
    [property:JsonIgnore(Condition=JsonIgnoreCondition.WhenWritingNull)] int[]? Cluster=null)
{
    public void Validate()
    {
        var chambers=Layout switch {0=>1,1=>2,2=>4,_=>Count};
        Data.Check(Cluster==null || DesignLimits.ValidRings(Cluster)
            && chambers<=DesignLimits.MaxChambers/Cluster.Sum(),"VISUAL","visual.cluster","Nieprawidłowy układ wylotów.");
        var split=Id?.Split('-');
        int last=split?.FirstOrDefault() switch {
            "LRE"=>11, "SRM" or "NEP"=>4, "HYB" or "ET"=>3, "DET"=>2, "GAS" or "EST"=>6,
            "EM" or "NTP"=>7, "BIM"=>1, "FUS" or "EX"=>8, _=>0
        };
        Data.Check(split is [_,var suffix] && int.TryParse(suffix,out int i)
            && i>=1 && i<=last && suffix==i.ToString("00"),"VISUAL","visual.id","Nieznany model 3D.");
        Data.Check(Nozzle is >=1 and <=11 && Shape is >=0 and <=3 && Propellant is >=0 and <=3
            && Layout is >=0 and <=5 && Housing is >=0 and <=2 && Mount is >=0 and <=1
            && Count is >=3 and <=DesignLimits.MaxChambers && Scale is >=.1 and <=5 && Diameter is >=.008 and <=200
            && Height is >=1e-10 and <=280 && Exit is >=.001 and <=200 && Length is >=.004 and <=82
            && Throat is >=.00025 and <=.99999 && Curve is >=0 and <=1 && Extension is >=0 and <=1,
            "VISUAL","visual","Parametry modelu 3D poza zakresem.");
    }
}
