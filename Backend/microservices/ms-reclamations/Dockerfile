# Etape 1 : Maven compile le code et cree le .jar
FROM maven:3.9-eclipse-temurin-17 AS build
WORKDIR /build
# Le pom.xml d'abord : les bibliotheques ne sont retelechargees que s'il change
COPY pom.xml .
RUN mvn -B -ntp dependency:go-offline
COPY src/main ./src/main
RUN mvn -B -ntp -Dmaven.test.skip=true package && cp target/*.jar /app.jar

# Etape 2 : image finale, avec seulement Java et le .jar
FROM eclipse-temurin:17-jre-jammy
WORKDIR /app
COPY --from=build /app.jar app.jar
# Le service ne tourne pas en root
USER 10001:10001
ENV JAVA_TOOL_OPTIONS="-Xms64m -Xmx384m -XX:ActiveProcessorCount=2"
EXPOSE 8084
ENTRYPOINT ["java", "-jar", "app.jar"]
