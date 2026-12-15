using System;
using System.Collections.Generic;
using System.IO;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

// One native messaging request per process. Paths come only from local registration.
internal static class NativeHost
{
    private const string Origin = "chrome-extension://foimmcmclfbdhiiahjkdmmdnmmpnnbio/";
    private static readonly Encoding Utf8 = new UTF8Encoding(false, true);
    private static readonly JavaScriptSerializer Json = new JavaScriptSerializer {
        MaxJsonLength = 32768, RecursionLimit = 4
    };

    private static object Pair(string[] args)
    {
        if (args.Length == 0 || args[0] != Origin) throw new InvalidDataException();
        using (var input = new BinaryReader(Console.OpenStandardInput()))
        {
            int length = input.ReadInt32();
            if (length < 1 || length > 1024) throw new InvalidDataException();
            byte[] bytes = input.ReadBytes(length);
            if (bytes.Length != length) throw new EndOfStreamException();
            var message = Json.Deserialize<Dictionary<string, object>>(Utf8.GetString(bytes));
            if (message.Count != 1 || message["type"] as string != "pair") throw new InvalidDataException();
        }

        string path = Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "native-settings.json");
        var settings = Json.Deserialize<Dictionary<string, object>>(File.ReadAllText(path, Utf8));
        string dataDir = (string)settings["dataDir"];
        int port = (int)settings["port"];
        if (!Regex.IsMatch(dataDir, @"^[A-Za-z]:[\\/]") || port < 1024 || port > 65535)
            throw new InvalidDataException();

        var file = new FileInfo(Path.Combine(dataDir, "token"));
        if (!file.Exists || (file.Attributes & (FileAttributes.ReparsePoint | FileAttributes.Device)) != 0 ||
            file.Length < 64 || file.Length > 66) throw new InvalidDataException();
        string token = File.ReadAllText(file.FullName, Utf8).TrimEnd('\r', '\n');
        if (!Regex.IsMatch(token, @"\A[a-f0-9]{64}\z")) throw new InvalidDataException();
        return new { ok = true, token = token, port = port };
    }

    public static void Main(string[] args)
    {
        object reply;
        try { reply = Pair(args); }
        catch { reply = new { ok = false, error = "NOT_READY" }; }
        byte[] body = Utf8.GetBytes(Json.Serialize(reply));
        using (var output = new BinaryWriter(Console.OpenStandardOutput()))
        {
            output.Write(body.Length);
            output.Write(body);
        }
    }
}
