using Workshop;
using Sim.Hardware;
using System.Diagnostics;
using System.Globalization;
using System.Reflection;
using System.Text;
using System.Text.Json;
using Microsoft.AspNetCore.Hosting.Server;
using Microsoft.AspNetCore.Hosting.Server.Features;

CultureInfo.DefaultThreadCurrentCulture=CultureInfo.InvariantCulture;
Console.OutputEncoding=new UTF8Encoding(false);
string? Option(string name)
{
    var i=Array.IndexOf(args,"--"+name);
    return i<0?null:i+1<args.Length?args[i+1]:throw new Fault("OPTION",name,"Brak wartości argumentu.");
}
static object Problem(Exception ex)=>ex switch
{
    Fault f=>f.Report,
    JsonException j=>new {code="JSON",field=j.Path,message="Sprawdź format, typ i kompletność danych. "+j.Path},
    IOException=>new {code="IO",field="workspace",message="Sprawdź pliki projektu i dostęp do katalogu."},
    _=>new {code="INVALID",field="request",message="Nieprawidłowe dane. "+ex.Message}
};

try
{
    var dir=Option("workspace")??Environment.GetEnvironmentVariable("WORKSHOP_HOME")??Path.Combine(AppContext.BaseDirectory,"Workspace");
    var store=new Storage(dir);
    var action=args.FirstOrDefault() is "--workspace" or "--no-open" ? "serve" : args.FirstOrDefault()??"serve";
    if(action is "help" or "--help" or "-h")
    {
        Console.WriteLine("""
        Eonward Workshop 0.7.0 | schema 1/2/3/4 | Sim 04740505
        Workshop [serve|init|list|validate|evaluate|draft|profile|switch|release|export|import|
                  quote|produce|reserve|return|mount|unmount|cancel|advance|balance|test|sweep|
                  physics|compare|trial|replay|restore|catalog|version|
                  payload|generate|rocket|save-build|pack|unpack|saturn|building|building-compare|save-building|
                  colony|save-scenario|complex|save-complex|settlement-pack|settlement-unpack|
                  tech-validate|tech-explain|tech-save|tech-profile|tech-export|tech-import]
          --study 0|1     tech-explain --id NODE
          --workspace DIR --file INPUT.json --json JSON --id ID --out OUTPUT.json --dry-run
          --units X --mode Instant|Simulation|Creative --seed N --transaction ID --source stock|fill|build
          --hours N --name NAME     serve --no-open
        JSON on stdout. Exit 0 success, 2 invalid request, 3 disk failure.
        """);
        return 0;
    }
    object Catalog()=>new {version=Data.App,model=Data.Model,candidate=Physics.Model,taperRatio=Physics.TaperRatio,
        physicsOptions=new PhysicsOptions(),physicsExample=Physics.Example,profiles=new[]{Bench.Early,Bench.Late},
        research=new {Research.Model,Research.Example,Research.Units},
        settlement=new {Buildings.Model,Buildings.CellMeters,Buildings.Samples,Buildings.Worlds,Buildings.Visuals,Project.Width,Project.Height},
        modules=Payloads.Parts,functions=Payloads.Functions,slots=Payloads.Slots,assemblyModel=Project.AssemblyModel,
        presets=EnginePresetCatalogue.All.Select((p,i)=>Bench.Preset(p,Bench.Late) with {Id=(i+1).ToString("x32")}),
        liquids=HardwareCatalogue.LiquidPairs,solids=HardwareCatalogue.SolidPropellants,
        tech=Bench.Technologies,limits=Bench.Limits,grains=Enum.GetNames<GrainGeometry>(),
        curves=EngineCurve.PresetNames.ToDictionary(x=>x,x=>EngineCurve.Preset(x)),
        defaults=new[]{EngineDesign.PressureFedDefault,EngineDesign.TurbopumpDefault,EngineDesign.SolidDefault}};
    if(action!="serve")
    {
        object output;
        if(action=="catalog") output=Catalog();
        else if(action=="version") output=new {app=Data.App,schema=4,researchModel=Research.Model,settlementModel=Buildings.Model,model=Data.Model,candidate=Physics.Model,assemblyModel=Project.AssemblyModel};
        else
        {
            var raw=Option("file") is string file ? File.ReadAllText(file):Option("json")??"{}";
            using var doc=JsonDocument.Parse(raw);
            var request=action=="saturn"&&doc.RootElement.TryGetProperty("engines",out _)
                ?new Request(Example:Data.Read<Saturn>(raw)):doc.RootElement.TryGetProperty("kind",out _) ?
                action=="tech-import"?new Request(ResearchPack:Data.Read<ResearchPack>(raw)):
                action=="settlement-unpack"?new Request(SettlementPack:Data.Read<SettlementPack>(raw)):
                action=="unpack"?new Request(Bundle:Data.Read<Bundle>(raw)):new Request(Package:Data.Read<Package>(raw)):Data.Read<Request>(raw);
            request=request with { Action=action, DryRun=request.DryRun || args.Contains("--dry-run"),
                Id=Option("id")??request.Id,Name=Option("name")??request.Name,Mode=Option("mode")??request.Mode,
                Transaction=Option("transaction")??request.Transaction,Source=Option("source")??request.Source,
                Units=int.Parse(Option("units")??request.Units.ToString()), Hours=long.Parse(Option("hours")??request.Hours.ToString()),
                Study=int.Parse(Option("study")??request.Study.ToString()),Seed=int.Parse(Option("seed")??request.Seed.ToString()) };
            using var cancel=new CancellationTokenSource();
            Console.CancelKeyPress+=(_,e)=>{e.Cancel=true;cancel.Cancel();};
            var response=JsonSerializer.SerializeToElement(store.Execute(request,cancel.Token),Data.Json);
            output=response.GetProperty("value");
            if(action is "validate" or "tech-validate" && ((JsonElement)output).TryGetProperty("valid",out var valid) && !valid.GetBoolean())
            {
                Console.WriteLine(Data.Encode(output));
                return 2;
            }
        }
        var json=Data.Encode(output);
        if(Option("out") is string dest)
        {
            using var writer=new StreamWriter(new FileStream(dest,FileMode.CreateNew,FileAccess.Write));
            writer.Write(json);
        }
        Console.WriteLine(json);
        return 0;
    }

    store.Start();
    var builder=WebApplication.CreateSlimBuilder(new WebApplicationOptions {Args=[],ContentRootPath=AppContext.BaseDirectory});
    builder.Logging.ClearProviders();
    builder.WebHost.ConfigureKestrel(options=>options.Listen(System.Net.IPAddress.Loopback,0));
    var server=builder.Build();
    var token=Data.Id();
    var lastSeen=Environment.TickCount64;
    server.Use(async (http,next)=>{
        if(http.Request.Host.Host!="127.0.0.1"){http.Response.StatusCode=403;return;}
        http.Response.Headers["Cache-Control"]="no-store";
        http.Response.Headers["Content-Security-Policy"]="default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'";
        http.Response.Headers["X-Content-Type-Options"]="nosniff";
        await next();
    });
    foreach(var asset in new[]{"index.html","style.css","app.js","drawing.js","physics.js","assembly.js","vehicle.js","build.css","settlement.css","settlement.js","colony.js","research.css","research.js","icon.svg"})
    {
        var stream=Assembly.GetExecutingAssembly().GetManifestResourceStream("Workshop.ui."+asset)!;
        using var reader=new StreamReader(stream);
        var contents=reader.ReadToEnd().Replace("__SESSION__",token);
        var mime=asset.Split('.').Last() switch {"css"=>"text/css","js"=>"text/javascript","svg"=>"image/svg+xml",_=>"text/html"};
        server.MapGet(asset=="index.html"?"/":"/"+asset,()=>Results.Text(contents,mime,Encoding.UTF8));
    }
    server.MapPost("/api",async (HttpContext http)=>{
        if(http.Request.Headers["X-Workshop"]!=token || !http.Request.HasJsonContentType()) return Results.StatusCode(403);
        Interlocked.Exchange(ref lastSeen,Environment.TickCount64);
        try
        {
            var body=await http.Request.ReadFromJsonAsync<Request>(Data.Json,http.RequestAborted)
                ??throw new Fault("EMPTY","json","Brak danych.");
            if(body.Action=="catalog") return Results.Json(new {value=Catalog(),folder=store.Folder,scale=store.FontScale},Data.Json);
            if(body.Action=="scale"){store.FontScale=body.Scale;return Results.Json(new {value=store.FontScale});}
            if(body.Action=="evaluate" && body.Spec!=null)
                return Results.Json(new {value=Bench.Evaluate(body.Spec)},Data.Json);
            if(body.Action=="ping") return Results.Ok();
            if(body.Action=="quit"){server.Lifetime.StopApplication();return Results.Ok();}
            var result=store.Execute(body,http.RequestAborted,true);
            return Results.Json(result,Data.Json);
        }
        catch(Exception ex){return Results.Json(Problem(ex),Data.Json,statusCode:400);}
    });
    await server.StartAsync();
    var url=server.Services.GetRequiredService<IServer>().Features.Get<IServerAddressesFeature>()!.Addresses.Single();
    Console.WriteLine($"Eonward Workshop {Data.App}  {url}\n{store.Folder}\nPozostaw to okno otwarte. Ctrl+C kończy pracę.");
    if(!args.Contains("--no-open"))
    {
        try{Process.Start(new ProcessStartInfo(url){UseShellExecute=true});}
        catch{Console.WriteLine("Otwórz adres w przeglądarce.");}
        _=Task.Run(async ()=>{
            while(Environment.TickCount64-Interlocked.Read(ref lastSeen)<600000) await Task.Delay(30000);
            server.Lifetime.StopApplication();
        });
    }
    await server.WaitForShutdownAsync();
    return 0;
}
catch(Exception ex)
{
    Console.Error.WriteLine(Data.Encode(Problem(ex)));
    return ex is IOException?3:2;
}
