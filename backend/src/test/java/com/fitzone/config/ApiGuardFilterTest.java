package com.fitzone.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

class ApiGuardFilterTest {

    private final ApiGuardFilter filter =
        new ApiGuardFilter(new AppProperties("Asia/Kolkata", List.of("localhost", "127.0.0.1", "::1"), null));

    private int status(String host, String path, boolean withHeader) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest("GET", path);
        request.setServerName(host);
        if (withHeader) {
            request.addHeader(ApiGuardFilter.HEADER, "1");
        }
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response.getStatus();
    }

    @Test
    void frontendRequestsToThisComputerPass() throws Exception {
        assertThat(status("localhost", "/api/summary", true)).isEqualTo(200);
        assertThat(status("127.0.0.1", "/api/meals", true)).isEqualTo(200);
        assertThat(status("[::1]", "/api/meals", true)).isEqualTo(200);
    }

    @Test
    void otherHostNamesAreRejected() throws Exception {
        // DNS rebinding: evil.example now resolves to 127.0.0.1, but the Host header gives it away
        assertThat(status("evil.example", "/api/meals", true)).isEqualTo(403);
    }

    @Test
    void requestsWithoutTheHeaderAreRejected() throws Exception {
        // e.g. <img src="http://127.0.0.1:8080/api/ai/weekly-insight?refresh=true"> on another site
        assertThat(status("127.0.0.1", "/api/ai/weekly-insight", false)).isEqualTo(403);
    }

    @Test
    void healthCheckAndNonApiPathsAreNotGuarded() throws Exception {
        assertThat(status("localhost", "/api/health", false)).isEqualTo(200);
        assertThat(status("evil.example", "/error", false)).isEqualTo(200);
    }
}
