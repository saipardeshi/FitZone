package com.fitzone.config;

import java.io.IOException;
import java.time.Duration;

import org.springframework.context.annotation.Configuration;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
import org.springframework.web.servlet.resource.PathResourceResolver;

/**
 * Serves the built frontend when it is packaged into the jar (the Docker image copies frontend/dist to
 * src/main/resources/static). One server, one address, no CORS. In local development the folder is
 * empty and the Vite dev server serves the frontend instead, so nothing here applies.
 */
@Configuration
@Order(Ordered.HIGHEST_PRECEDENCE) // register "/**" before Spring Boot's default static handler
public class FrontendConfig implements WebMvcConfigurer {

    private static final String LOCATION = "classpath:/static/";

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        // Vite puts a content hash in these file names, so they never change: cache them for a year.
        registry.addResourceHandler("/assets/**")
            .addResourceLocations(LOCATION + "assets/")
            .setCacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable());
        // index.html, sw.js, manifest, icons: always check for a newer version, so a redeploy shows up.
        registry.addResourceHandler("/**")
            .addResourceLocations(LOCATION)
            .setCacheControl(CacheControl.noCache())
            .resourceChain(true)
            .addResolver(new AppRouteResolver());
    }

    /**
     * Serves a file when it exists. App routes such as /reports or /food have no file: they get index.html
     * and React Router shows the right page. Unknown /api paths and missing files (anything with a dot)
     * stay a 404.
     */
    static class AppRouteResolver extends PathResourceResolver {
        @Override
        protected Resource getResource(String resourcePath, Resource location) throws IOException {
            Resource file = super.getResource(resourcePath, location);
            if (file != null) {
                return file;
            }
            boolean appRoute = !resourcePath.startsWith("api/") && !resourcePath.contains(".");
            return appRoute ? super.getResource("index.html", location) : null;
        }
    }
}
