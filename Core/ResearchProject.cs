namespace Workshop;

public partial class Project
{
    public ResearchGraph ResearchDraft {get;set;} = Research.Example;

    public IEnumerable<string> Impacts(ResearchNode node)
    {
        bool Engine(Blueprint spec) => node.Effects.Any(e => e.Kind is "range" or "add" ||
            e.Kind=="tech" && Bench.Required(spec).Contains(e.Target));
        bool Cargo(Payload payload) => Payloads.Parts.Any(p => payload.Parts?.GetValueOrDefault(p.Slot)==p.Id &&
            node.Effects.Any(e => e.Kind=="part" && e.Target==p.Id || e.Kind=="tech" && e.Target==p.Tech));
        bool Building(string key) => node.Effects.Any(e=> e.Kind=="variant" && e.Target==key ||
            e.Kind=="recipe" && Site(key).Variant.Base.OxygenPerHour>0);
        if (Engine(Draft)) yield return "Szkic · "+Draft.Name;
        foreach (var r in Library.Where(r=>Engine(r.Spec))) yield return r.Spec.Name+" · "+r.Key;
        foreach (var b in Builds)
        {
            if (b.Payload!=null && Cargo(b.Payload) || b.Rocket is { } rocket &&
                (rocket.Stages.Any(s=>Engine(Find(s.Engine).Spec)) || rocket.PayloadKey!=null && Cargo(FindBuild(rocket.PayloadKey).Payload!)))
                yield return b.Name+" · "+b.Key;
        }
        foreach (var b in Sites.Where(b=>Building(b.Key))) yield return b.Variant.Base.Name+" · "+b.Key;
        foreach (var c in Complexes.Where(c=>c.Items.Any(i=>Building(i.Site)))) yield return c.Name+" · "+c.Key;
        foreach (var s in Scenarios.Where(s=>s.Current.Items.Concat(s.Initial.Items).Any(i=>Building(i.Site)))) yield return s.Name+" · "+s.Id;
    }

    public object ResearchCommand(Request q)
    {
        var graph = q.Graph ?? ResearchDraft;
        if (q.Action=="tech-import")
        {
            Data.Check(q.ResearchPack is { Schema:1,Kind:"research",Model:Research.Model,Graph:not null },
                "MODEL","researchPack","Nieobsługiwany format drzewa technologii.");
            graph = q.ResearchPack.Graph;
        }
        var result = Research.Analyze(this,graph);
        if (q.Action=="tech-validate") return result;
        if (q.Action=="tech-save")
        {
            ResearchDraft=graph;
            return result;
        }
        Data.Check(q.Study is 0 or 1,"STUDY","study","Wybierz scenariusz 0 albo 1.");
        var study = result.Studies[q.Study];
        if (q.Action=="tech-explain")
            return study.States.FirstOrDefault(n=>n.Id==q.Id) ?? throw new Fault("MISSING","id","Nie znaleziono badania.");
        var problem = result.Notes.FirstOrDefault(n=>n.Error);
        if (problem!=null) throw new Fault(problem.Code,problem.Field,problem.Message);
        if (q.Action=="tech-export") return new ResearchPack(1,"research",Research.Model,graph);
        ResearchDraft=graph;
        if (q.Action=="tech-import") return result;
        var source = graph.Studies[q.Study].Profile;
        var profile = new Profile(Data.Id(),string.IsNullOrWhiteSpace(q.Name)?source.Name+" · W7":q.Name,
            source.Year,study.Tech,study.Access);
        Bench.CheckProfile(profile);
        Profiles.Add(profile);
        Draft=Draft with {Profile=profile};
        return profile;
    }
}
