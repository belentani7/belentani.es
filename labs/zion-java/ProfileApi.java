import com.sun.net.httpserver.HttpExchange;
import com.sun.net.httpserver.HttpHandler;
import com.sun.net.httpserver.HttpServer;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.stream.Collectors;

/**
 * ProfileApi — kernel Java 21 del perfil integro de belentani.es.
 *
 * Zero-dep: solo JDK 21 (jdk.httpserver incluido), sin Maven/Gradle.
 * Lee la constelación generada por Python
 * (data/perfil-constelacion.csv, de `python3 -m tools.perfil build`) y sirve
 * la API del perfil + la propia página WebGL2 (public/constelacion.html).
 *
 *   javac -d out *.java && java -cp out ProfileApi --repo . --port 8787
 *
 * Rutas:
 *   GET /health                   {"status":"ok","stars":N}
 *   GET /api/profile              todas las estrellas en JSON
 *   GET /api/stats                conteo por tipo
 *   GET /api/star?id=kind:ref     una estrella (404 si no existe)
 *   GET /constelacion             página WebGL2 standalone
 *   GET /constelacion-data.js     dataset que consume la página
 */
public final class ProfileApi {

    /** Una estrella de la constelación (fila del CSV de Python). */
    public record Star(String id, String label, String kind, double x, double y, double z,
                       double size, String color, String refTable, String refId) {
    }

    /** Conteo de estrellas por tipo. */
    public record KindCount(String kind, int count) {
    }

    private final Path repo;
    private final List<Star> stars;
    private final Map<String, Star> byId;

    public ProfileApi(Path repo) throws IOException {
        this.repo = repo.toAbsolutePath().normalize();
        this.stars = List.copyOf(loadStars(this.repo.resolve("data/perfil-constelacion.csv")));
        Map<String, Star> map = new LinkedHashMap<>();
        for (Star s : stars) {
            map.put(s.id(), s);
        }
        this.byId = Map.copyOf(map);
    }

    // -------------------------------------------------------------- CSV

    /** Carga las estrellas desde el CSV generado por tools.perfil (RFC 4180). */
    public static List<Star> loadStars(Path csv) throws IOException {
        List<String> lines = Files.readAllLines(csv, StandardCharsets.UTF_8);
        List<Star> stars = new ArrayList<>();
        for (int i = 1; i < lines.size(); i++) { // línea 0 = cabecera
            String line = lines.get(i);
            if (line.isBlank()) {
                continue;
            }
            List<String> c = splitCsv(line);
            if (c.size() < 10) {
                throw new IOException("CSV con columnas insuficientes en línea " + (i + 1) + ": " + line);
            }
            stars.add(new Star(
                    c.get(0), c.get(1), c.get(2),
                    Double.parseDouble(c.get(3)), Double.parseDouble(c.get(4)),
                    Double.parseDouble(c.get(5)), Double.parseDouble(c.get(6)),
                    c.get(7), c.get(8), c.get(9)));
        }
        return stars;
    }

    /** Split CSV con soporte de comillas y comillas escapadas (""). */
    public static List<String> splitCsv(String line) {
        List<String> out = new ArrayList<>();
        StringBuilder cur = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (inQuotes) {
                if (ch == '"') {
                    if (i + 1 < line.length() && line.charAt(i + 1) == '"') {
                        cur.append('"');
                        i++;
                    } else {
                        inQuotes = false;
                    }
                } else {
                    cur.append(ch);
                }
            } else if (ch == '"') {
                inQuotes = true;
            } else if (ch == ',') {
                out.add(cur.toString());
                cur.setLength(0);
            } else {
                cur.append(ch);
            }
        }
        out.add(cur.toString());
        return out;
    }

    // -------------------------------------------------------------- JSON

    /** Escapa un string como literal JSON (null -> "null"). */
    public static String quote(String s) {
        if (s == null) {
            return "null";
        }
        StringBuilder b = new StringBuilder("\"");
        for (int i = 0; i < s.length(); i++) {
            char ch = s.charAt(i);
            switch (ch) {
                case '"' -> b.append("\\\"");
                case '\\' -> b.append("\\\\");
                case '\n' -> b.append("\\n");
                case '\r' -> b.append("\\r");
                case '\t' -> b.append("\\t");
                case '\b' -> b.append("\\b");
                case '\f' -> b.append("\\f");
                default -> {
                    if (ch < 0x20) {
                        b.append(String.format("\\u%04x", (int) ch));
                    } else {
                        b.append(ch);
                    }
                }
            }
        }
        return b.append('"').toString();
    }

    private static String starJson(Star s) {
        return "{\"id\":" + quote(s.id())
                + ",\"label\":" + quote(s.label())
                + ",\"kind\":" + quote(s.kind())
                + ",\"x\":" + s.x() + ",\"y\":" + s.y() + ",\"z\":" + s.z()
                + ",\"size\":" + s.size()
                + ",\"color\":" + quote(s.color())
                + ",\"ref_table\":" + quote(s.refTable())
                + ",\"ref_id\":" + quote(s.refId()) + "}";
    }

    /** JSON completo del perfil: {"repo":"belentani.es","stars":[...]} */
    public String profileJson() {
        String body = stars.stream().map(ProfileApi::starJson).collect(Collectors.joining(","));
        return "{\"repo\":\"belentani.es\",\"stars\":[" + body + "]}";
    }

    public List<KindCount> stats() {
        return stars.stream()
                .collect(Collectors.groupingBy(Star::kind, Collectors.counting()))
                .entrySet().stream()
                .map(e -> new KindCount(e.getKey(), e.getValue().intValue()))
                .sorted(Comparator.comparing(KindCount::kind))
                .toList();
    }

    private String statsJson() {
        String byKind = stats().stream()
                .map(k -> "{\"kind\":" + quote(k.kind()) + ",\"count\":" + k.count() + "}")
                .collect(Collectors.joining(","));
        return "{\"total\":" + stars.size() + ",\"by_kind\":[" + byKind + "]}";
    }

    public Star find(String id) {
        return id == null ? null : byId.get(id);
    }

    public int starCount() {
        return stars.size();
    }

    // -------------------------------------------------------------- HTTP

    public HttpServer start(int port) throws IOException {
        HttpServer server = HttpServer.create(new InetSocketAddress(port), 0);
        server.setExecutor(Executors.newVirtualThreadPerTaskExecutor());
        server.createContext("/", new Router());
        server.start();
        return server;
    }

    private final class Router implements HttpHandler {
        @Override
        public void handle(HttpExchange ex) throws IOException {
            String path = ex.getRequestURI().getPath();
            try {
                // Pattern matching en switch (Java 21)
                switch (path) {
                    case "/health" -> send(ex, 200, "application/json; charset=utf-8",
                            "{\"status\":\"ok\",\"stars\":" + stars.size() + "}");
                    case "/api/profile" -> send(ex, 200, "application/json; charset=utf-8", profileJson());
                    case "/api/stats" -> send(ex, 200, "application/json; charset=utf-8", statsJson());
                    case "/api/star" -> starById(ex);
                    case "/constelacion" -> sendFile(ex, repo.resolve("public/constelacion.html"), "text/html; charset=utf-8");
                    case "/constelacion-data.js" -> sendFile(ex, repo.resolve("public/constelacion-data.js"),
                            "text/javascript; charset=utf-8");
                    default -> send(ex, 404, "application/json; charset=utf-8",
                            "{\"error\":\"not found\",\"path\":" + quote(path) + "}");
                }
            } catch (Exception e) {
                send(ex, 500, "application/json; charset=utf-8",
                        "{\"error\":" + quote(String.valueOf(e.getMessage())) + "}");
            }
        }

        private void starById(HttpExchange ex) throws IOException {
            String id = queryParam(ex.getRequestURI().getRawQuery(), "id");
            Star star = find(id);
            if (star == null) {
                send(ex, 404, "application/json; charset=utf-8",
                        "{\"error\":\"star not found\",\"id\":" + quote(id) + "}");
            } else {
                send(ex, 200, "application/json; charset=utf-8", starJson(star));
            }
        }
    }

    private static String queryParam(String rawQuery, String name) {
        if (rawQuery == null) {
            return null;
        }
        for (String pair : rawQuery.split("&")) {
            int eq = pair.indexOf('=');
            if (eq > 0 && pair.substring(0, eq).equals(name)) {
                return URLDecoder.decode(pair.substring(eq + 1), StandardCharsets.UTF_8);
            }
        }
        return null;
    }

    private static void send(HttpExchange ex, int status, String contentType, String body) throws IOException {
        byte[] bytes = body.getBytes(StandardCharsets.UTF_8);
        ex.getResponseHeaders().set("Content-Type", contentType);
        ex.sendResponseHeaders(status, bytes.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }

    private static void sendFile(HttpExchange ex, Path file, String contentType) throws IOException {
        if (!Files.isRegularFile(file)) {
            send(ex, 404, "application/json; charset=utf-8",
                    "{\"error\":\"file not found\",\"path\":" + quote(file.getFileName().toString()) + "}");
            return;
        }
        byte[] bytes = Files.readAllBytes(file);
        ex.getResponseHeaders().set("Content-Type", contentType);
        ex.sendResponseHeaders(200, bytes.length);
        try (OutputStream out = ex.getResponseBody()) {
            out.write(bytes);
        }
    }

    // -------------------------------------------------------------- main

    public static void main(String[] args) throws Exception {
        Path repo = Path.of(".").toAbsolutePath().normalize();
        int port = 8787;
        for (int i = 0; i < args.length; i++) {
            switch (args[i]) {
                case "--repo" -> {
                    if (i + 1 < args.length) {
                        repo = Path.of(args[++i]).toAbsolutePath().normalize();
                    }
                }
                case "--port" -> {
                    if (i + 1 < args.length) {
                        port = Integer.parseInt(args[++i]);
                    }
                }
                default -> throw new IllegalArgumentException("argumento desconocido: " + args[i]);
            }
        }
        ProfileApi api = new ProfileApi(repo);
        HttpServer server = api.start(port);
        int actual = server.getAddress().getPort();
        System.out.println("ProfileApi en http://localhost:" + actual + "/constelacion (stars=" + api.starCount() + ")");
        new CountDownLatch(1).await();
    }
}
