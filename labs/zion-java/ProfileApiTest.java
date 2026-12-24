import com.sun.net.httpserver.HttpServer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.file.Path;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * ProfileApiTest — verificación del kernel Java 21 del perfil integro.
 * Sin JUnit (zero-dep): asserts en main + salida "PROFILE-API TESTS OK".
 *
 *   javac -d out *.java && java -cp out ProfileApiTest
 */
public final class ProfileApiTest {

    private static int passed = 0;

    private static void check(boolean condition, String label) {
        if (!condition) throw new AssertionError("FALLO: " + label);
        passed++;
        System.out.println("PASS  " + label);
    }

    public static void main(String[] args) throws Exception {
        Path repo = Path.of(args.length > 0 ? args[0] : ".").toAbsolutePath().normalize();

        // 1. CSV de la constelación
        List<ProfileApi.Star> stars = ProfileApi.loadStars(repo.resolve("data/perfil-constelacion.csv"));
        check(stars.size() >= 20, "CSV con " + stars.size() + " estrellas (>= 20)");
        check(stars.stream().allMatch(s -> !s.id().isBlank() && !s.label().isBlank()), "ids y labels no vacíos");
        check(stars.stream().allMatch(s -> s.color().matches("#[0-9a-fA-F]{6}")), "colores hex válidos");
        check(stars.stream().allMatch(s -> Math.abs(s.x()) <= 1.01 && Math.abs(s.y()) <= 1.01),
                "geometría acotada en [-1, 1]");

        // 2. unicidad de ids y coherencia de stats
        long unique = stars.stream().map(ProfileApi.Star::id).distinct().count();
        check(unique == stars.size(), "ids únicos (" + unique + ")");
        ProfileApi api = new ProfileApi(repo);
        int sum = api.stats().stream().mapToInt(ProfileApi.KindCount::count).sum();
        check(sum == stars.size(), "stats suma == total (" + sum + ")");
        check(api.stats().stream().map(ProfileApi.KindCount::kind).collect(Collectors.toSet())
                .containsAll(List.of("chapter", "system", "world")), "kinds canónicos presentes");

        // 3. capítulo canónico accesible
        ProfileApi.Star genesis = api.find("chapter:genesis");
        check(genesis != null && genesis.label().contains("Génesis"), "estrella chapter:genesis presente");

        // 4. parser CSV con comillas
        List<String> cols = ProfileApi.splitCsv("a,\"b, con coma\",\"doble \"\"comilla\"\"\",d");
        check(cols.size() == 4 && cols.get(1).equals("b, con coma") && cols.get(2).equals("doble \"comilla\""),
                "splitCsv RFC 4180");

        // 5. escapado JSON
        check(ProfileApi.quote("a\"b\\c\nd").equals("\"a\\\"b\\\\c\\nd\""), "quote() escapa \" \\ \\n");
        check(ProfileApi.quote(null).equals("null"), "quote(null) -> null");

        // 6. JSON de perfil bien formado (sin nuevas líneas rotas)
        String profile = api.profileJson();
        check(profile.startsWith("{\"repo\":\"belentani.es\"") && profile.endsWith("]}"),
                "profileJson envuelto");
        check(profile.chars().filter(c -> c == '{').count() == profile.chars().filter(c -> c == '}').count(),
                "llaves balanceadas en profileJson");

        // 7. smoke HTTP con hilos virtuales
        HttpServer server = api.start(0);
        int port = server.getAddress().getPort();
        HttpClient client = HttpClient.newHttpClient();
        try {
            HttpResponse<String> health = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/health")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(health.statusCode() == 200 && health.body().contains("\"status\":\"ok\""), "GET /health");

            HttpResponse<String> stats = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/stats")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(stats.statusCode() == 200 && stats.body().contains("\"by_kind\":["), "GET /api/stats");

            HttpResponse<String> one = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/star?id=chapter:genesis"))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(one.statusCode() == 200 && one.body().contains("Génesis"), "GET /api/star?id=chapter:genesis");

            HttpResponse<String> missing = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/api/star?id=nope")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(missing.statusCode() == 404, "GET /api/star inexistente -> 404");

            HttpResponse<String> page = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/constelacion")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(page.statusCode() == 200 && page.body().contains("__PERFIL_CONSTELACION__"),
                    "GET /constelacion sirve la página WebGL");

            HttpResponse<String> js = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/constelacion-data.js"))
                            .GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(js.statusCode() == 200 && js.headers().firstValue("Content-Type").orElse("")
                    .contains("text/javascript"), "GET /constelacion-data.js con Content-Type correcto");

            HttpResponse<String> nf = client.send(
                    HttpRequest.newBuilder(URI.create("http://localhost:" + port + "/no-existe")).GET().build(),
                    HttpResponse.BodyHandlers.ofString());
            check(nf.statusCode() == 404, "ruta desconocida -> 404");
        } finally {
            server.stop(0);
        }

        System.out.println("PROFILE-API TESTS OK (" + passed + " aserciones)");
    }
}
