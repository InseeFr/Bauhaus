---
title: How to Configure the Back-Office Locally
---

When you run the Back-Office from source (`spring-boot:run`), you often need a
few properties that differ from `application.properties`: Swagger on, dev tools
on, a check turned off, a form field hidden to try something out. This page
shows how to set them once, in a local file, instead of retyping them on every
launch.

## Prerequisites

- [mise](https://mise.jdx.dev/) installed and activated in your shell
  (`eval "$(mise activate zsh)"` or the `bash` equivalent in your shell profile)
- A JDK 25 (the `java` on the `PATH` may be a JRE without `javac`)

## 1. Declare the properties in `mise.local.toml`

At the root of `Bauhaus-Back-Office`, create (or edit) `mise.local.toml`. This
file is ignored by Git (see `.gitignore`), so it stays on your machine.

Add the properties to the `[env]` section, as a single
`SPRING_APPLICATION_JSON` variable:

```toml
[env]
SPRING_APPLICATION_JSON = '{"fr.insee.rmes.bauhaus.swagger.enabled":true,"fr.insee.rmes.bauhaus.enable-dev-tools":true,"fr.insee.rmes.bauhaus.default-contributor-check-enabled":false,"fr.insee.rmes.bauhaus.hidden-fields.physical-instance":["description"]}'
```

The value must stay valid JSON on one line, wrapped in single quotes.

## 2. Check that the variable is exported

From the `Bauhaus-Back-Office` directory:

```shell
echo $SPRING_APPLICATION_JSON
```

If the output is empty, mise is not activated in this shell. Either activate it,
or load the environment for the current shell:

```shell
eval "$(mise env -s zsh)"
```

## 3. Start the Back-Office

```shell
./mvnw clean install -DskipTests && ./mvnw -pl module-bauhaus-bo spring-boot:run
```

No `-Dspring-boot.run.arguments` is needed any more: the properties come from
the environment.

## How it works

1. **mise exports the variable.** Every entry of the `[env]` section becomes an
   environment variable of the shell, inherited by the Maven process and the
   JVM it starts.
2. **Spring Boot reads `SPRING_APPLICATION_JSON` at startup.** It is a variable
   Spring Boot knows natively: its JSON content becomes a property source, with
   a higher priority than `application.properties`. The JSON above is
   equivalent to:

   ```properties
   fr.insee.rmes.bauhaus.swagger.enabled=true
   fr.insee.rmes.bauhaus.enable-dev-tools=true
   fr.insee.rmes.bauhaus.default-contributor-check-enabled=false
   fr.insee.rmes.bauhaus.hidden-fields.physical-instance=description
   ```

3. **The application binds the properties as usual.** For example,
   `BauhausConfiguration` (`@ConfigurationProperties` with the prefix
   `fr.insee.rmes.bauhaus`) receives `hidden-fields.*` in its `hiddenFields`
   map, which `/client-config` then sends to the frontend.

### Why JSON rather than one environment variable per property?

Spring Boot also accepts properties as upper-case environment variables
(`FR_INSEE_RMES_BAUHAUS_SWAGGER_ENABLED=true`). That conversion drops dashes, so
it cannot express a map key such as `physical-instance`: Spring would bind
`physicalinstance`, which the frontend does not look for. JSON keeps the exact
property names.

## Override a value for a single run

Command-line arguments have a higher priority than `SPRING_APPLICATION_JSON`.
To change one value without editing the file:

```shell
./mvnw -pl module-bauhaus-bo spring-boot:run \
  -Dspring-boot.run.arguments="--fr.insee.rmes.bauhaus.swagger.enabled=false"
```

## Running from IntelliJ

A run configuration started from IntelliJ does not go through your shell, so
mise variables are not there. Either add `SPRING_APPLICATION_JSON` to the run
configuration's environment variables, or pass the properties as program
arguments (`--fr.insee.rmes.bauhaus.swagger.enabled=true …`).

## Useful properties

| Property | Effect |
| --- | --- |
| `fr.insee.rmes.bauhaus.swagger.enabled` | Exposes Swagger UI (`<contextPath>/swagger-ui.html`) and the OpenAPI document |
| `fr.insee.rmes.bauhaus.enable-dev-tools` | Enables the frontend dev tools, sent through `/client-config` |
| `fr.insee.rmes.bauhaus.default-contributor-check-enabled` | `false` turns off the default contributor check |
| `fr.insee.rmes.bauhaus.hidden-fields.<form>` | Fields hidden in a form, both in the UI and in the Back-Office. Example: `physical-instance` → `["description"]` |
