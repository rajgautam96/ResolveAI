package com.resolveai;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.security.authentication.*;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.*;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.*;

@Configuration
class SecurityConfig {
    @Bean PasswordEncoder passwordEncoder() { return new BCryptPasswordEncoder(); }
    @Bean CorsConfigurationSource corsSource(@Value("${resolve.cors-origin}") String origin) {
        CorsConfiguration c=new CorsConfiguration();
        c.setAllowedOrigins(Arrays.asList(origin.split(",")));
        c.setAllowedMethods(List.of("GET","POST","PATCH","DELETE","OPTIONS"));
        c.setAllowedHeaders(List.of("Authorization","Content-Type"));
        UrlBasedCorsConfigurationSource source=new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**",c); return source;
    }
    @Bean SecurityFilterChain security(HttpSecurity http, TokenService tokens) throws Exception {
        http.csrf(c->c.disable()).cors(c->{})
          .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
          .authorizeHttpRequests(a->a.requestMatchers("/api/auth/login","/api/config","/error").permitAll()
            .requestMatchers(org.springframework.http.HttpMethod.OPTIONS,"/**").permitAll()
            .anyRequest().authenticated())
          .exceptionHandling(e->e.authenticationEntryPoint((req,res,ex)->res.sendError(401)))
          .addFilterBefore(new TokenFilter(tokens),UsernamePasswordAuthenticationFilter.class);
        return http.build();
    }
}
class TokenFilter extends OncePerRequestFilter {
    private final TokenService tokens;
    TokenFilter(TokenService tokens) { this.tokens=tokens; }
    @Override protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws ServletException, IOException {
        String header=req.getHeader("Authorization");
        if(header!=null && header.startsWith("Bearer ")) {
            tokens.lookup(header.substring(7)).ifPresent(user->{
                var auth=new UsernamePasswordAuthenticationToken(user.id.toString(),null,
                    List.of(new SimpleGrantedAuthority("ROLE_"+user.role.name())));
                SecurityContextHolder.getContext().setAuthentication(auth);
            });
        }
        chain.doFilter(req,res);
    }
}
