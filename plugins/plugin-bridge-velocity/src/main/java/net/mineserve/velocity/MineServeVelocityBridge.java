package net.mineserve.velocity;

import com.google.inject.Inject;
import com.velocitypowered.api.event.Subscribe;
import com.velocitypowered.api.event.proxy.ProxyInitializeEvent;
import com.velocitypowered.api.plugin.Plugin;
import com.velocitypowered.api.proxy.ProxyServer;
import org.slf4j.Logger;

@Plugin(
        id = "mineserve-velocity-bridge",
        name = "MineServeVelocityBridge",
        version = "0.1.0-SNAPSHOT",
        authors = {"MineServe"}
)
public final class MineServeVelocityBridge {
    private final ProxyServer server;
    private final Logger logger;

    @Inject
    public MineServeVelocityBridge(ProxyServer server, Logger logger) {
        this.server = server;
        this.logger = logger;
    }

    @Subscribe
    public void onProxyInit(ProxyInitializeEvent event) {
        logger.info("MineServeVelocityBridge initialized with {} registered server(s).",
                server.getAllServers().size());
    }
}
