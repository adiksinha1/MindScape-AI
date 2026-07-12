FROM maven:3.9.6-eclipse-temurin-21-alpine
WORKDIR /app
COPY pom.xml .
COPY src ./src
RUN mvn compile
EXPOSE 7000
CMD ["mvn", "exec:java"]
