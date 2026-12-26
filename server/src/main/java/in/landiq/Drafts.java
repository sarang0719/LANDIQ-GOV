package in.landiq;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;

@RestController
@RequestMapping("/api/drafts")
class Drafts {
 private final JdbcTemplate db;
 Drafts(JdbcTemplate db){this.db=db;}
 record Change(String survey,String content,int version){}
 @GetMapping
 List<Map<String,Object>> history(@RequestParam String survey){
  return db.queryForList("SELECT version,content,created_at FROM deed_version WHERE survey=? ORDER BY version DESC",survey);
 }
 @PostMapping
 @Transactional
 Map<String,Object> save(@RequestBody Change change){
  if(change.content()==null||change.content().length()>200000)throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
  var parcel=db.queryForList("SELECT id FROM parcel WHERE survey=? FOR UPDATE",change.survey());
  if(parcel.isEmpty())throw new ResponseStatusException(HttpStatus.NOT_FOUND);
  int current=db.queryForObject("SELECT COALESCE(MAX(version),0) FROM deed_version WHERE survey=?",Integer.class,change.survey());
  if(current!=change.version())throw new ResponseStatusException(HttpStatus.CONFLICT,"Draft changed. Reload versions before saving.");
  db.update("INSERT INTO deed_version(survey,version,content) VALUES(?,?,?)",change.survey(),current+1,change.content());
  return Map.of("version",current+1);
 }
}
