using MySqlConnector;
using System.Text.Json;

var settingsPath = args.Length > 0 ? args[0] : @"C:\Users\Admin\Desktop\Life5RP-repo\settings\mainDB.json";
var sqlPath = args.Length > 1 ? args[1] : @"C:\Users\Admin\Desktop\Life5RP-repo\DB\migrations\2026-07-22_shop_enterpoints_ROLLBACK.sql";
var json = JsonDocument.Parse(await File.ReadAllTextAsync(settingsPath));
var root = json.RootElement;
var cs = $"Server={root.GetProperty("Server").GetString()};Database={root.GetProperty("DataBase").GetString()};User ID={root.GetProperty("User").GetString()};Password={root.GetProperty("Password").GetString()};AllowUserVariables=true";
var sql = await File.ReadAllTextAsync(sqlPath);
await using var conn = new MySqlConnection(cs);
await conn.OpenAsync();
await using var cmd = new MySqlCommand(sql, conn);
var n = await cmd.ExecuteNonQueryAsync();
Console.WriteLine($"OK rowsAffected={n}");
