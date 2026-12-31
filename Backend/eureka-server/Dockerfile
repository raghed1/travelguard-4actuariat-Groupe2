# syntax=docker/dockerfile:1
# Etape 1 : Maven compile le code et cree le .jar
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
COPY pom.xml .
COPY src/main ./src/main
RUN --mount=type=cache,target=/root/.m2,sharing=locked \
    mvn -B -ntp -Dmaven.test.skip=true package && cp target/*.jar /app.jar

# Etape 2 : image finale legere avec seulement Java 17, curl (healthcheck) et le .jar
FROM eclipse-temurin:17-jre-jammy
RUN apt-get update && apt-get install -y --no-install-recommends curl \
    && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY --from=build /app.jar app.jar
# Le serveur Eureka ne tourne pas en root
USER 10001:10001
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx384m -XX:ActiveProcessorCount=2"
EXPOSE 8761
ENTRYPOINT ["java", "-jar", "app.jar"]
