package in.landiq;

import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
class Registry {
    private final JdbcTemplate db;
    Registry(JdbcTemplate db) { this.db = db; }

    @GetMapping("/session")
    Map<String,Object> session(@AuthenticationPrincipal OidcUser user, Authentication auth, CsrfToken csrf) {
        if(user==null)return Map.of("subject","local-demo","name","Local demo","officer",false,"csrf",csrf.getToken());
        return Map.of("subject",user.getSubject(),"name",user.getPreferredUsername(),
            "officer",auth.getAuthorities().stream().anyMatch(a -> a.getAuthority().equals("ROLE_officer")),
            "csrf",csrf.getToken());
    }

    @GetMapping("/parcels")
    List<Map<String,Object>> search(@RequestParam(defaultValue="") String q, @RequestParam(defaultValue="") String district) {
        return db.queryForList("""
            SELECT survey,village,district,area,land_use AS use,owner,review,terrain,
                   ST_AsGeoJSON(boundary) AS geometry
              FROM parcel WHERE strpos(lower(concat_ws(' ',survey,village,district)),lower(?)) > 0
               AND (? = '' OR district = ?) ORDER BY id
            """, q.trim(), district, district);
    }

    @GetMapping("/reviews")
    List<Map<String,Object>> reviews() {
        return db.queryForList("SELECT survey,village,district FROM parcel WHERE review ORDER BY id");
    }
}
