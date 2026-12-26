package in.landiq;

import java.util.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.http.HttpStatus;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.oidc.web.logout.OidcClientInitiatedLogoutSuccessHandler;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.oauth2.core.oidc.user.OidcUserAuthority;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.HttpStatusEntryPoint;
import org.springframework.security.web.util.matcher.AntPathRequestMatcher;

@SpringBootApplication
public class WorkspaceServer {
    public static void main(String[] args) { SpringApplication.run(WorkspaceServer.class, args); }

    @Bean
    SecurityFilterChain security(HttpSecurity http, ClientRegistrationRepository clients) throws Exception {
        var logout = new OidcClientInitiatedLogoutSuccessHandler(clients);
        logout.setPostLogoutRedirectUri("http://127.0.0.1:4180/signed-out.html");
        return http.authorizeHttpRequests(a -> a
                .requestMatchers("/signed-out.html", "/error").permitAll()
                .requestMatchers("/api/reviews").hasRole("officer")
                .anyRequest().hasAnyRole("citizen", "officer"))
            .exceptionHandling(e -> e.defaultAuthenticationEntryPointFor(
                new HttpStatusEntryPoint(HttpStatus.UNAUTHORIZED), new AntPathRequestMatcher("/api/**"))
                .defaultAuthenticationEntryPointFor(new org.springframework.security.web.authentication.LoginUrlAuthenticationEntryPoint("/oauth2/authorization/keycloak"),new AntPathRequestMatcher("/**")))
            .oauth2Login(login -> login.defaultSuccessUrl("/", true).userInfoEndpoint(info -> info.userAuthoritiesMapper(authorities -> {
                var result = new HashSet<org.springframework.security.core.GrantedAuthority>(authorities);
                for (var authority : authorities) {
                    if (authority instanceof OidcUserAuthority oidc) {
                        List<String> roles = oidc.getIdToken().getClaimAsStringList("landiq_roles");
                        if (roles != null) roles.stream().filter(Set.of("citizen","officer")::contains)
                            .map(r -> new SimpleGrantedAuthority("ROLE_" + r)).forEach(result::add);
                    }
                }
                return result;
            })))
            .logout(l -> l.logoutSuccessHandler(logout)).build();
    }
}
