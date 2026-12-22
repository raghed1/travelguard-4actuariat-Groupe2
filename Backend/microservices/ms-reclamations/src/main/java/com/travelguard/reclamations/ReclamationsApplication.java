package com.travelguard.reclamations;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients // active les clients Feign (AssuranceClient, VoyageClient)
public class ReclamationsApplication {

    public static void main(String[] args) {
        SpringApplication.run(ReclamationsApplication.class, args);
    }
}
