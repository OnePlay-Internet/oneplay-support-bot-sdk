type JQueryStatic = any;
/**
 * Adds `$(el).supportBot(options)` and `$.supportBot(options)`.
 *
 *   $("#help").supportBot({ api: { baseUrl } });   // render into an element
 *   $("#help").supportBot("open");                 // call an instance method
 *   $("#help").supportBot("instance");             // get the instance
 *   $("#help").on("supportbot:ticket", (event, detail) => …);
 *   $.supportBot({ api: { baseUrl } });            // floating launcher
 *
 * Returns false when jQuery is not available.
 */
declare function registerJQueryPlugin($?: JQueryStatic): boolean;

export { registerJQueryPlugin };
