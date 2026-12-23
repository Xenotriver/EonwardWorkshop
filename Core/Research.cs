namespace Workshop;

// Each route is a conjunction. Completing any route meets the research prerequisite.
public record ResearchNode(string Id, string Name, int Year, int Cost, int Hours, int Metal,
    string[][] Routes, string[] Experiments, string[] Buildings, Effect[] Effects);
public record Effect(string Kind, string Target, double Min = 0, double Max = 0);
public record NodePosition(string Id, int X, int Y, string Group = "");
public record Study(Profile Profile, string[] Researched, string[] Experiments, string[] Buildings,
    long Credits = 10000, long Metal = 100);
public record ResearchGraph(ResearchNode[] Nodes, NodePosition[] Layout, Study[] Studies);
public record ResearchPack(int Schema, string Kind, string Model, ResearchGraph Graph);
public record Band(string Field, string Unit, double Min, double Max, string[] Sources);
public record Access(string[] Blocked, Band[] Bands)
{
    public bool Blocks(string key) => Blocked.Contains(key);
    public void Check()
    {
        Data.Check(Blocked is not null && Bands is not null &&
            Blocked.All(k => k != null && (k.StartsWith("part:",StringComparison.Ordinal) ||
                k.StartsWith("variant:",StringComparison.Ordinal) || k == "recipe:oxygen"))
            && Bands.All(b => b is { Field:not null, Unit:not null, Sources:not null } &&
                Research.Units.GetValueOrDefault(b.Field) == b.Unit && b.Min <= b.Max &&
                Bench.Limits.TryGetValue(b.Field,out var lim) && b.Min >= lim.Min && b.Max <= lim.Max),
            "PROFILE","profile.access","Nieprawidłowe ograniczenia profilu.");
    }
}
public record Condition(string Key, string Label, bool Met);
public record ResearchState(string Id, bool Done, bool Ready, bool Reachable, Condition[][] Routes,
    Condition[] Conditions, string[] Projects)
{
    public bool Override => Done && !Ready;
    public bool CanStart => !Done && Ready;
}
public record StudyResult(ResearchState[] States, string[] Tech, string[] Unlocked, Access Access);
public record ResearchResult(Note[] Notes, StudyResult[] Studies)
{
    public bool Valid => !Notes.Any(n => n.Error);
}
public static class Research
{
    public const string Model = "Workshop/W7.1";
    public static readonly Dictionary<string,string> Units = new()
    {
        ["chamberPressureBar"]="bar", ["chamberDiameterMm"]="mm", ["exitDiameterMm"]="mm",
        ["testAltitudeKm"]="km", ["nozzleLengthMm"]="mm", ["pumpMarginPercent"]="%"
    };

    public static ResearchGraph Example => new([
        new("A","Metalurgia",1940,300,8,2,[],[],[],[]),
        new("B","Mechanika płynów",1942,500,12,1,[],[],[],[]),
        new("C","Napęd licencyjny",1955,2400,4,0,[],[],[],[]),
        new("D","Turbopompy",1946,1200,24,8,[["A","B"],["C"]],[],[],
            [new("tech","pump"),new("part","motor"),new("range","chamberPressureBar",1,65)]),
        new("E","Wysokie ciśnienie",1957,1800,36,6,[["D"]],["test-01"],["lab"],
            [new("tech","high"),new("add","chamberPressureBar",Max:15)]),
        new("F","Produkcja tlenu",1950,900,20,5,[["D"]],[],[],[new("recipe","oxygen"),new("variant","plant")])
    ],[
        new("A",40,50,"Materiały"),new("B",40,208,"Podstawy"),new("C",40,366,"Transfer"),
        new("D",330,208,"Napęd"),new("E",620,112,"Napęd"),new("F",620,304,"Kolonia")
    ],[
        new(Bench.Early,["A"],[],[]),
        new(Bench.Late,["A","B","D","E","F"],["test-01"],["lab"])
    ]);

    // Even an inconsistent graph may be stored as a draft. Reject malformed containers
    // and unbounded recursion before running graph algorithms or loading the editor.
    public static void CheckShape(ResearchGraph g)
    {
        Data.Check(g is { Nodes.Length: <= 256, Studies.Length: 2, Layout.Length: <= 256 }
            && g.Layout.All(p => p is { Id:not null, Group:not null, X: >= 0 and <= 20000, Y: >= 0 and <= 20000 }),
            "GRAPH","graph","Oczekiwano dwóch profili i maksymalnie 256 węzłów.");
        static bool Strings(string[]? a) => a is { Length: <= 256 } && a.All(x => x != null);
        foreach (var n in g.Nodes)
            Data.Check(n is { Id:not null, Name:not null, Routes.Length: <= 256, Effects.Length: <= 256 }
                && Strings(n.Experiments) && Strings(n.Buildings) && n.Routes.All(Strings)
                && n.Effects.All(e => e is { Kind:not null, Target:not null }),
                "NODE","graph.nodes","Niekompletne dane węzła.");
        foreach (var s in g.Studies)
        {
            Data.Check(s != null && Strings(s.Researched) && Strings(s.Experiments) && Strings(s.Buildings)
                && s.Credits >= 0 && s.Metal >= 0,"STUDY","graph.studies","Sprawdź dane scenariusza.");
            Bench.CheckProfile(s.Profile);
        }
    }

    public static ResearchResult Analyze(Project project, ResearchGraph graph)
    {
        CheckShape(graph);
        var notes = new List<Note>();
        void Error(string code,string field,string message) => notes.Add(new(code,field,message,true));
        var index = new Dictionary<string,ResearchNode>();
        var buildings = Buildings.Samples.Concat(project.Sites).Select(b => b.Key).ToHashSet();
        foreach (var n in graph.Nodes)
        {
            if (!index.TryAdd(n.Id,n)) Error("DUPLICATE",n.Id,"Powielony identyfikator badania.");
            if (string.IsNullOrWhiteSpace(n.Name) || string.IsNullOrWhiteSpace(n.Id) ||
                n.Id.Contains(',') || n.Year is < 1900 or > 2200 || n.Cost < 0 || n.Hours <= 0 || n.Metal < 0)
                Error("NODE",n.Id,"Sprawdź ID, nazwę, rok, koszt, czas i metal.");
            if (n.Experiments.Any(string.IsNullOrWhiteSpace) || n.Experiments.Distinct().Count()!=n.Experiments.Length ||
                n.Buildings.Distinct().Count()!=n.Buildings.Length)
                Error("REQUIREMENT",n.Id,"Wymagania muszą mieć unikalne, niepuste ID.");
            foreach (var b in n.Buildings.Except(buildings)) Error("DANGLING",n.Id+".buildings","Brak budynku "+b);
            foreach (var effect in n.Effects)
            {
                bool valid = effect.Kind switch
                {
                    "tech" => Bench.Technologies.ContainsKey(effect.Target),
                    "part" => Payloads.Parts.Any(p => p.Id == effect.Target),
                    "recipe" => effect.Target == "oxygen",
                    "variant" => buildings.Contains(effect.Target),
                    "range" or "add" => Units.ContainsKey(effect.Target),
                    _ => false
                };
                if (!valid) Error("TARGET",n.Id+".effects","Nieznany efekt "+effect.Kind+" · "+effect.Target);
            }
            if (n.Effects.Distinct().Count() != n.Effects.Length) Error("DUPLICATE",n.Id+".effects","Powielony efekt.");
        }
        foreach (var n in index.Values)
        {
            var routes = new HashSet<string>();
            for (int i=0; i<n.Routes.Length; i++)
            {
                string path = $"{n.Id}.routes[{i}]";
                var route = n.Routes[i];
                if (route.Length == 0) Error("EMPTY",path,"Usuń pustą ścieżkę albo dodaj warunek.");
                if (route.Distinct().Count() != route.Length || !routes.Add(Data.Encode(route.Order())))
                    Error("DUPLICATE",path,"Powielony warunek lub ścieżka.");
                foreach (var id in route.Except(index.Keys)) Error("DANGLING",path,$"Brak badania {n.Id} → {id}.");
            }
        }
        var reachable = new HashSet<string>();
        // Least fixed point, independent of the selected year and manual completions.
        bool changed;
        do
        {
            changed = false;
            foreach (var n in index.Values)
                if (n.Routes.Length == 0 || n.Routes.Any(r => r.Length > 0 && r.All(reachable.Contains)))
                    changed |= reachable.Add(n.Id);
        } while (changed);
        foreach (var id in index.Keys.Except(reachable)) Error("UNREACHABLE",id,"Brak osiągalnej ścieżki do "+id+".");
        Cycles(index,reachable,notes);
        var impacts = index.Values.ToDictionary(n=>n.Id,n=>project.Impacts(n).ToArray());
        var effects = index.Values.SelectMany(n=>n.Effects.Select(e=>(n.Id,Effect:e))).ToArray();
        // Catch incompatible definitions even when neither study has researched them yet.
        Bands(effects,notes,"graph");
        var results = new List<StudyResult>();
        foreach (var s in graph.Studies)
        {
            var done = s.Researched.ToHashSet();
            foreach (var id in done.Except(index.Keys)) Error("DANGLING","researched","Brak ukończonego badania "+id);
            if (done.Count != s.Researched.Length) Error("DUPLICATE","researched","Powielone ukończone badanie.");
            var states = new List<ResearchState>();
            foreach (var n in index.Values)
            {
                List<Condition> conditions = [
                    new("year",$"Rok {n.Year}",s.Profile.Year>=n.Year),
                    new("credits",$"{n.Cost} kr",s.Credits>=n.Cost),
                    new("metal",$"Metal · {n.Metal}",s.Metal>=n.Metal)
                ];
                conditions.AddRange(n.Experiments.Select(x=>new Condition("experiment","Próba · "+x,s.Experiments.Contains(x))));
                conditions.AddRange(n.Buildings.Select(x=>new Condition("building","Budynek · "+x,s.Buildings.Contains(x))));
                var paths = n.Routes.Select(r=>r.Select(id=>new Condition(id,index.GetValueOrDefault(id)?.Name??id,index.ContainsKey(id)&&done.Contains(id))).ToArray()).ToArray();
                var ready = conditions.All(c=>c.Met) && (paths.Length==0 || paths.Any(path=>path.Length>0 && path.All(c=>c.Met)));
                states.Add(new(n.Id,done.Contains(n.Id),ready,reachable.Contains(n.Id),paths,conditions.ToArray(),impacts[n.Id]));
            }
            var active = effects.Where(x=>done.Contains(x.Id)).ToArray();
            static string Key(Effect e) => e.Kind+":"+e.Target;
            var grants = active.Where(x=>x.Effect.Kind is not ("range" or "add")).Select(x=>Key(x.Effect)).Distinct().Order().ToArray();
            var tech = s.Profile.Tech.Except(effects.Where(x=>x.Effect.Kind=="tech").Select(x=>x.Effect.Target))
                .Union(active.Where(x=>x.Effect.Kind=="tech").Select(x=>x.Effect.Target)).Order().ToArray();
            var blocked = effects.Where(x=>x.Effect.Kind is "part" or "recipe" or "variant")
                .Select(x=>Key(x.Effect)).Except(grants).Order().ToArray();
            var path = "studies["+results.Count+"]";
            var bands = Bands(active,notes,path).ToList();
            // The W1 production gate remains in effect even if a wider envelope is granted.
            if (!tech.Contains("high"))
            {
                const string field = "chamberPressureBar";
                var old = bands.Find(b=>b.Field==field);
                if (old == null || old.Max > 40)
                {
                    if (old!=null) bands.Remove(old);
                    if (old?.Min > 40) Error("RANGE",path+"."+field,"Powyżej 40 bar wymagana jest technologia high.");
                    else bands.Add(new(field,"bar",old?.Min??Bench.Limits[field].Min,40,
                        [..old?.Sources??[], "W1 · brak high, maks. 40"]));
                }
            }
            var access = new Access(blocked,bands.ToArray());
            results.Add(new(states.ToArray(),tech,grants,access));
        }
        return new(notes.Distinct().ToArray(),results.ToArray());
    }

    static Band[] Bands((string Id,Effect Effect)[] effects,List<Note> notes,string path)
    {
        var result = new List<Band>();
        foreach (var field in Units.Keys)
        {
            var set = effects.Where(x=>x.Effect.Target==field && x.Effect.Kind is "range" or "add").OrderBy(x=>x.Id,StringComparer.Ordinal).ToArray();
            if (set.Length==0) continue;
            var limit = Bench.Limits[field];
            double lo=limit.Min, hi=limit.Max;
            var sources = new List<string>();
            foreach (var (id,e) in set.Where(x=>x.Effect.Kind=="range"))
            {
                lo=Math.Max(lo,e.Min); hi=Math.Min(hi,e.Max);
                sources.Add($"{id} · {e.Min}…{e.Max}");
            }
            bool conflict = lo>hi;
            foreach (var (id,e) in set.Where(x=>x.Effect.Kind=="add"))
            {
                lo+=e.Min; hi+=e.Max;
                sources.Add($"{id} · Δ {e.Min} / {e.Max}");
            }
            lo=Math.Max(lo,limit.Min); hi=Math.Min(hi,limit.Max);
            if (conflict || lo>hi || !double.IsFinite(lo) || !double.IsFinite(hi))
                notes.Add(new("RANGE",path+"."+field,"Sprzeczne zakresy · "+string.Join(", ",sources),true));
            else result.Add(new(field,Units[field],lo,hi,sources.ToArray()));
        }
        return result.ToArray();
    }

    // Tarjan components classify every participant, including self-loops.
    static void Cycles(Dictionary<string,ResearchNode> index,HashSet<string> reachable,List<Note> notes)
    {
        var number = new Dictionary<string,int>();
        var low = new Dictionary<string,int>();
        var stack = new Stack<string>();
        var open = new HashSet<string>();
        var edges = index.ToDictionary(p=>p.Key,p=>p.Value.Routes.SelectMany(r=>r).Where(index.ContainsKey).Distinct().ToArray());
        void Visit(string id)
        {
            low[id]=number[id]=number.Count;
            open.Add(id); stack.Push(id);
            foreach (var next in edges[id])
            {
                if (!number.ContainsKey(next)) { Visit(next); low[id]=Math.Min(low[id],low[next]); }
                else if (open.Contains(next)) low[id]=Math.Min(low[id],number[next]);
            }
            if (low[id]!=number[id]) return;
            var members = new List<string>();
            string item;
            do { item=stack.Pop(); open.Remove(item); members.Add(item); } while(item!=id);
            if (members.Count==1 && !edges[id].Contains(id)) return;
            var closed = !members.All(reachable.Contains);
            var trail = members.SelectMany(k=>edges[k].Where(members.Contains).Select(v=>k+" → "+v));
            notes.Add(new(closed?"CYCLE":"CYCLE_OPEN",id,
                (closed?"Zamknięty cykl lub nieosiągalna gałąź":"Cykl z wejściem OR")+" · "+string.Join(", ",trail),closed));
        }
        foreach (var id in index.Keys) if (!number.ContainsKey(id)) Visit(id);
    }
}
