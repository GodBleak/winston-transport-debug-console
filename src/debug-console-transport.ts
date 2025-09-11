import Transport, { TransportStreamOptions } from "winston-transport"
import type { LogEntry } from "winston"
import inspector from "node:inspector"

export interface DebugConsoleOptions extends TransportStreamOptions {
    /**
     * Map unsupported Winston levels to existing inspector console methods.
     * @throws if you try to use a level that isn’t supported and isn’t mapped.
     */
    levelMap?: LevelMap | { [level: string]: InspectorConsoleMethods }
    /**
     * Whether to log the `info` object as the last argument to the console method.
     */
    logInfo?: boolean
}

export class DebugConsole extends Transport {
    private levelMap: LevelMap
    private logInfo: boolean

    constructor(options?: DebugConsoleOptions) {
        super(options || {})
        if (!("console" in inspector)) throw new Error("`console` is not available from `node:inspector`. Are you using node>=11.0.0?")
        if (options?.levelMap) this.levelMap = options.levelMap instanceof Map ? options.levelMap : new Map(Object.entries(options.levelMap))
        else this.levelMap = new Map()
        this.logInfo = options?.logInfo ?? false

        for (const [, method] of this.levelMap.entries()) {
            if (!(method in inspector.console)) throw new Error(`Invalid levelMap: inspector.console has no method "${method}"`)
        }
    }

    log(info: LogEntry, next: () => unknown) {
        setImmediate(() => this.emit("logged", info))

        const givenLevel = info.level.replace(/\u001b\[\d+m/g, "")
        if (!(givenLevel in inspector.console) && !this.levelMap.has(givenLevel))
            throw new Error(
                `The level "${givenLevel}" is not available for \`inspector.console\`\nAvailable levels: ${Object.keys(inspector.console).join(", ")}`
            )

        const level = this.levelMap.get(givenLevel) ?? givenLevel
        const method = inspector.console[level]

        const SPLAT = Symbol.for("splat")

        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const args: any = [info.message]
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        if (info[SPLAT as any]) args.push(...info[SPLAT as any])

        if (this.logInfo) args.push(info)

        method(...args)

        next?.()
    }
}

type InspectorConsoleMethods = keyof typeof inspector.console
type LevelMap = Map<string, InspectorConsoleMethods>
