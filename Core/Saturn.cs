using System.Reflection;

namespace Workshop;

public record Saturn(Blueprint[] Engines,Rocket Rocket)
{
    static Saturn ReadExample()
    {
        using var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Workshop.examples.saturn.json")
            ??throw new Fault("RESOURCE","saturn","Brak definicji AS-506.");
        using var reader=new StreamReader(stream);
        return Data.Read<Saturn>(reader.ReadToEnd());
    }

    public static object Install(Project p,Saturn? example)
    {
        var saturn=example??ReadExample();
        Data.Check(saturn is {Engines.Length:2,Rocket.Stages.Length:3}
            && saturn.Engines.All(e=>e!=null) && saturn.Rocket.PayloadKey==null
            && saturn.Rocket.Stages.All(s=>s!=null)
            && saturn.Rocket.Stages.Select(s=>s.Count).SequenceEqual(new[]{5,5,1})
            && saturn.Rocket.Stages.Select(s=>s.Engine).SequenceEqual(saturn.Engines.Select(e=>e.Id+"-1").Append(saturn.Engines[1].Id+"-1")),
            "EXAMPLE","saturn","Oczekiwano dwóch silników i trzech stopni 5/5/1 bez ładunku.");
        var before=p.Library.Count;
        var builds=p.Builds.Count;
        foreach(var engine in saturn.Engines)
        {
            var revision=new Revision(engine.Id+"-1",1,engine);
            p.Import(p.Export(revision));
        }
        var item=p.AddBuild(new(saturn.Rocket.Id+"-1",1,Bench.Late,null,saturn.Rocket));
        return new {item,enginesAdded=p.Library.Count-before,rocketsAdded=p.Builds.Count-builds,
            report=Launch.Analyze(p,saturn.Rocket)};
    }
}
