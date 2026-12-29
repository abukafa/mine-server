plugins {
    java
}

allprojects {
    group = "net.mineserve"
    version = "0.1.0-SNAPSHOT"

    repositories {
        mavenCentral()
        maven("https://repo.papermc.io/repository/maven-public/")
    }
}

subprojects {
    apply(plugin = "java")

    java {
        toolchain {
            languageVersion.set(JavaLanguageVersion.of(21))
        }
    }

    tasks.withType<JavaCompile> {
        options.encoding = "UTF-8"
    }
}

val paperPlugins = listOf(
    "plugin-bridge-paper",
    "plugin-example-chronobounty",
    "plugin-example-aetherrelics",
    "plugin-example-ecopulse"
)

tasks.register<Copy>("collectPluginJars") {
    group = "distribution"
    description = "Collects all compiled plugin JARs into plugins/dist and infra/data/*/plugins"

    val allPluginProjects = paperPlugins + listOf("plugin-bridge-velocity")
    dependsOn(allPluginProjects.map { ":$it:jar" })

    from(allPluginProjects.map { project(":$it").layout.buildDirectory.dir("libs") }) {
        include("*.jar")
    }
    into(layout.projectDirectory.dir("dist"))

    doLast {
        val distDir = layout.projectDirectory.dir("dist").asFile
        val survivalPlugins = layout.projectDirectory.dir("../infra/data/survival/plugins").asFile
        val velocityPlugins = layout.projectDirectory.dir("../infra/data/velocity/plugins").asFile
        survivalPlugins.mkdirs()
        velocityPlugins.mkdirs()

        distDir.listFiles { f -> f.extension == "jar" }?.forEach { jarFile ->
            val targetDir = if (jarFile.name.contains("velocity")) velocityPlugins else survivalPlugins
            jarFile.copyTo(File(targetDir, jarFile.name), overwrite = true)
        }
    }
}

tasks.named("build") {
    finalizedBy("collectPluginJars")
}
