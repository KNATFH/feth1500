// Atölyenin ürettiği resimleri resim/ klasörüne yazar. Çalıştırma: java arac/Yukle.java
import com.sun.net.httpserver.HttpServer;
import java.net.*;
import java.nio.file.*;

public class Yukle {
  public static void main(String[] a) throws Exception {
    var s = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 8124), 0);
    s.createContext("/", x -> {
      var ad = x.getRequestURI().getPath().substring(1);
      var kaynak = x.getRequestHeaders().getFirst("Origin");
      x.getResponseHeaders().add("Access-Control-Allow-Origin", "http://localhost:8123");
      boolean tamam = "http://localhost:8123".equals(kaynak) && x.getRequestMethod().equals("POST")
        && ad.matches("[a-z0-9-]{1,20}\\.webp");
      if (tamam) Files.write(Path.of("resim", ad), x.getRequestBody().readNBytes(2_000_000));
      x.sendResponseHeaders(tamam ? 200 : 403, -1);
      x.close();
    });
    s.start();
  }
}
