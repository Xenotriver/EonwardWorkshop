using System.Globalization;
using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;
using Workshop;

[assembly: SupportedOSPlatform("browser")]

public static partial class Browser
{
    static void Main() { }

    [JSExport]
    public static string Run(string request, string current, string replacement)
    {
        CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
        try
        {
            var q = Data.Read<Request>(request);
            if (q.Action == "catalog") return Data.Encode(new { value = Session.Catalog() });
            if (q.Action == "evaluate" && q.Spec != null)
                return Data.Encode(new { value = Bench.Evaluate(q.Spec) });

            if (q.Action is "restore" or "open-project")
            {
                Data.Check(replacement.Length > 0,"MISSING","backup","Brak zapisu do wczytania.");
                var next = Session.Parse(replacement);
                long version = 0;
                if (current.Length > 0)
                {
                    var previous = Session.Parse(current);
                    version = previous.Version;
                    Data.Check(q.Version == null || version == q.Version,"STALE","version",
                        "Nowszy zapis w innej karcie. Odśwież stronę.");
                }
                next.Version = checked(Math.Max(version,next.Version)+1);
                next.Schema = 4;
                return Data.Encode(new { next.Version, value = true, save = Data.Encode(next) });
            }
            var p = current.Length == 0 ? new Project() : Session.Parse(current);
            var result = Session.Execute(p,q,CancellationToken.None,true);
            string? save = current.Length == 0 || (Commands.Writes(q) && !q.DryRun) ? Data.Encode(p) : null;
            return Data.Encode(new { result, save });
        }
        catch (Exception e) { return Data.Encode(new { error = Session.Problem(e) }); }
    }
}
