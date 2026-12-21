using Sim.Hardware;
using System.Text.Json;
using System.Text.Json.Serialization;
using System.Globalization;
CultureInfo.CurrentCulture = CultureInfo.InvariantCulture;
var options = new JsonSerializerOptions
{
    PropertyNamingPolicy = JsonNamingPolicy.CamelCase,
    Converters = {new JsonStringEnumConverter()}
};
var runs = EnginePresetCatalogue.All.ToDictionary(p => p.Id, p => EngineTestRunner.CreateWithSeed(p.Design, 0, 42));
Console.WriteLine(JsonSerializer.Serialize(runs, options));
