package com.prafulmartis.website;

import java.util.List;
import java.net.URI;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.ModelAndView;

@RestController
public class ProfileController {
    @Value("${website.frontend-url:http://localhost:5173/}")
    private URI frontendUrl;

    @GetMapping("/")
    public ModelAndView home() {
        if (new ClassPathResource("static/index.html").exists()) {
            return new ModelAndView("forward:/index.html");
        }
        return new ModelAndView("redirect:" + frontendUrl);
    }

    @GetMapping("/api/profile")
    public Profile profile() {
        return new Profile(
                "Praful Martis",
                "VP Software Engineering",
                "For 20 years, I’ve led teams and built the data platforms behind global finance — from high-throughput payment rails to cloud modernization and production-grade AI.",
                "Mumbai, India",
                List.of(
                        new CareerEntry(
                                "2019 — PRESENT",
                                "Vice President · Data Engineering",
                                "JPMORGAN CHASE",
                                "Leading distributed teams and data strategy for Intraday Liquidity. Scaled real-time platforms beyond 100M events a day, modernized cloud infrastructure, and championed production-grade AI workflows."
                        ),
                        new CareerEntry(
                                "2013 — 2018",
                                "Senior Associate · Engineering Lead",
                                "JPMORGAN CHASE",
                                "Established foundational liquidity data ingress, grew global market-feed coverage, and led cross-datacenter migrations with zero data loss."
                        ),
                        new CareerEntry(
                                "2011 — 2013",
                                "Software Engineer · Financial Data Platforms",
                                "MSCI",
                                "Built enterprise reference-data and market-data platforms across multiple asset classes using Java, Spring, GWT and Oracle."
                        ),
                        new CareerEntry(
                                "2007 — 2010",
                                "Software Engineer · Enterprise Systems",
                                "INFOSYS",
                                "Built and supported high-availability enterprise applications for DHL APAC, from design and delivery through production support."
                        ),
                        new CareerEntry(
                                "2006",
                                "Software Developer",
                                "THIRDWARE SOLUTIONS",
                                "Started out building executive performance reports with Hyperion Essbase for Aditya Birla Group."
                        )
                ),
                List.of(
                        "Engineering leadership",
                        "Data platforms",
                        "Distributed systems",
                        "Payments",
                        "Cloud modernization",
                        "Applied AI",
                        "Production resilience"
                )
        );
    }

    @GetMapping("/api/health")
    public Health health() {
        return new Health("UP");
    }

    @GetMapping("/api/resume")
    public ResponseEntity<Resource> resume() {
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        "inline; filename=\"Praful_Martis_VP_Software_Engineering_Resume.pdf\"")
                .body(new ClassPathResource(
                        "static/Praful_Martis_VP_Software_Engineering_Resume.pdf"));
    }

    public record Profile(
            String name,
            String title,
            String intro,
            String location,
            List<CareerEntry> career,
            List<String> focus
    ) {}

    public record CareerEntry(String period, String role, String company, String summary) {}

    public record Health(String status) {}
}
