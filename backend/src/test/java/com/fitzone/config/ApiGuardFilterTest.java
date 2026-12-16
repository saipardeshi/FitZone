package com.fitzone.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;

import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.fitzone.access.AccessTokens;

class ApiGuardFilterTest {

    private static final List<String> LOCAL = List.of("localhost", "127.0.0.1", "::1");

    private static AppProperties props(List<String> hosts, String password) {
        return new AppProperties("Asia/Kolkata", hosts, password, null);
    }

    private static ApiGuardFilter filter(AppProperties props) {
        return new ApiGuardFilter(props, new AccessTokens(props));
    }

    private static int status(ApiGuardFilter filter, String host, String path, boolean withHeader, String token)
            throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.setServerName(host);
        if (withHeader) {
            request.addHeader(ApiGuardFilter.HEADER, "1");
        }
        if (token != null) {
            request.addHeader("Authorization", "Bearer " + token);
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    /** On your own computer: no password, only localhost. */
    @Nested
    class Local {
        private final ApiGuardFilter filter = filter(props(LOCAL, ""));

        @Test
        void frontendRequestsToThisComputerPass() throws Exception {
            assertThat(status(filter, "localhost", "/api/summary", true, null)).isEqualTo(200);
            assertThat(status(filter, "127.0.0.1", "/api/meals", true, null)).isEqualTo(200);
            assertThat(status(filter, "[::1]", "/api/meals", true, null)).isEqualTo(200);
        }

        @Test
        void otherHostNamesAreRejected() throws Exception {
            // DNS rebinding: evil.example now resolves to 127.0.0.1, but the Host header gives it away
            assertThat(status(filter, "evil.example", "/api/meals", true, null)).isEqualTo(403);
        }

        @Test
        void requestsWithoutTheHeaderAreRejected() throws Exception {
            // e.g. <img src="http://127.0.0.1:8080/api/ai/weekly-insight?refresh=true"> on another site
            assertThat(status(filter, "127.0.0.1", "/api/ai/weekly-insight", false, null)).isEqualTo(403);
        }

        @Test
        void healthCheckAndNonApiPathsAreNotGuarded() throws Exception {
            assertThat(status(filter, "localhost", "/api/health", false, null)).isEqualTo(200);
            assertThat(status(filter, "evil.example", "/error", false, null)).isEqualTo(200);
        }
    }

    /** Hosted: any host name, password required. */
    @Nested
    class Hosted {
        private final AppProperties props = props(List.of("*"), "correct horse battery");
        private final AccessTokens tokens = new AccessTokens(props);
        private final ApiGuardFilter filter = new ApiGuardFilter(props, tokens);

        @Test
        void anyHostWorksWithAValidToken() throws Exception {
            String token = tokens.issue().token();
            assertThat(status(filter, "fitzone.onrender.com", "/api/summary", true, token)).isEqualTo(200);
        }

        @Test
        void noOrBadTokenIsRejected() throws Exception {
            assertThat(status(filter, "fitzone.onrender.com", "/api/summary", true, null)).isEqualTo(401);
            assertThat(status(filter, "fitzone.onrender.com", "/api/summary", true, "v1.99999999999.forged")).isEqualTo(401);
            String other = new AccessTokens(props(List.of("*"), "a different password")).issue().token();
            assertThat(status(filter, "fitzone.onrender.com", "/api/summary", true, other)).isEqualTo(401);
        }

        @Test
        void healthAndUnlockNeedNoToken() throws Exception {
            assertThat(status(filter, "fitzone.onrender.com", "/api/health", false, null)).isEqualTo(200);
            assertThat(status(filter, "fitzone.onrender.com", "/api/access", true, null)).isEqualTo(200);
        }

        @Test
        void theHeaderIsStillRequired() throws Exception {
            assertThat(status(filter, "fitzone.onrender.com", "/api/summary", false, tokens.issue().token())).isEqualTo(403);
        }
    }

    @Test
    void anyHostWithoutAPasswordRefusesToStart() {
        assertThatThrownBy(() -> filter(props(List.of("*"), "")))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("FITZONE_PASSWORD");
    }

    @Test
    void aShortPasswordRefusesToStart() {
        assertThatThrownBy(() -> new AccessTokens(props(LOCAL, "short")))
            .isInstanceOf(IllegalStateException.class)
            .hasMessageContaining("at least 8");
    }
}
