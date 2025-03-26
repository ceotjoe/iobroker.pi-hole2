"use strict";

/*
 * Created with @iobroker/create-adapter v2.6.5
 */

// The adapter-core module gives you access to the core ioBroker functions
// you need to create an adapter
const utils = require("@iobroker/adapter-core");

// Load your modules here, e.g.:
// const fs = require("fs");
const request = require("request");

class PiHole2 extends utils.Adapter {

	/**
	 * @param {Partial<utils.AdapterOptions>} [options={}]
	 */
	constructor(options) {
		super({
			...options,
			name: "pi-hole2",
		});
		this.on("ready", this.onReady.bind(this));
		this.on("stateChange", this.onStateChange.bind(this));
		// this.on("objectChange", this.onObjectChange.bind(this));
		// this.on("message", this.onMessage.bind(this));
		this.on("unload", this.onUnload.bind(this));
	}

	/**
	 * Is called when databases are connected and adapter received configuration.
	 */
	async onReady() {
		// Initialize your adapter here

		// The adapters config (in the instance object everything under the attribute "native") is accessible via
		// this.config:
		this.log.info("config piholeIP:" + this.config.piholeIP);
		this.log.info("config piholeToken: " + this.config.piholeToken);
		this.log.info("config piholeRenew: " + this.config.piholeRenew);

		/*
		For every state in the system there has to be also an object of type state
		Here a simple template for a boolean variable named "testVariable"
		Because every adapter instance uses its own unique namespace variable names can't collide with other adapters variables
		*/
		await this.setObjectNotExistsAsync("deactPiHoleTime", {
			type: "state",
			common: {
				name: "interval for deactivating pi-hole",
				type: "number",
				role: "value.interval",
				read: true,
				write: true
			},
			native: {},
		});

		await this.setObjectNotExistsAsync("actPiHole", {
			type: "state",
			common: {
				name: "activate pi-hole",
				type: "boolean",
				role: "button.start",
				read: true,
				write: true
			},
			native: {},
		});


		// In order to get state updates, you need to subscribe to them. The following line adds a subscription for our variable we have created above.
		this.subscribeStates("deactPiHoleTime");
		this.subscribeStates("actPiHole");
		// You can also add a subscription for multiple states. The following line watches all states starting with "lights."
		// this.subscribeStates("lights.*");
		// Or, if you really must, you can also watch all states. Don't do this if you don't need to. Otherwise this will cause a lot of unnecessary load on the system:
		// this.subscribeStates("*");

		/*
			setState examples
			you will notice that each setState will cause the stateChange event to fire (because of above subscribeStates cmd)
		*/
		// the variable testVariable is set to true as command (ack=false)
		await this.setStateAsync("testVariable", true);

		// same thing, but the value is flagged "ack"
		// ack should be always set to true if the value is received from or acknowledged from the target system
		await this.setStateAsync("testVariable", { val: true, ack: true });

		// same thing, but the state is deleted after 30s (getState will return null afterwards)
		await this.setStateAsync("testVariable", { val: true, ack: true, expire: 30 });

		// examples for the checkPassword/checkGroup functions
		let result = await this.checkPasswordAsync("admin", "iobroker");
		this.log.info("check user admin pw iobroker: " + result);

		result = await this.checkGroupAsync("admin", "admin");
		this.log.info("check group user admin group admin: " + result);
	}

	/**
	 * Is called when adapter shuts down - callback has to be called under any circumstances!
	 * @param {() => void} callback
	 */
	onUnload(callback) {
		try {
			// Here you must clear all timeouts or intervals that may still be active
			// clearTimeout(timeout1);
			// clearTimeout(timeout2);
			// ...
			// clearInterval(interval1);

			callback();
		} catch (e) {
			callback();
		}
	}

	// If you need to react to object changes, uncomment the following block and the corresponding line in the constructor.
	// You also need to subscribe to the objects with `this.subscribeObjects`, similar to `this.subscribeStates`.
	// /**
	//  * Is called if a subscribed object changes
	//  * @param {string} id
	//  * @param {ioBroker.Object | null | undefined} obj
	//  */
	// onObjectChange(id, obj) {
	// 	if (obj) {
	// 		// The object was changed
	// 		this.log.info(`object ${id} changed: ${JSON.stringify(obj)}`);
	// 	} else {
	// 		// The object was deleted
	// 		this.log.info(`object ${id} deleted`);
	// 	}
	// }

	/**
	 * Is called if a subscribed state changes
	 * @param {string} id
	 * @param {ioBroker.State | null | undefined} state
	 */
	onStateChange(id, state) {
		if (state) {
			// The state was changed
			this.log.info(`state ${id} changed: ${state.val} (ack = ${state.ack})`);
		} else {
			// The state was deleted
			this.log.info(`state ${id} deleted`);
		}
	}

	string2number(input) {
		if (typeof(input) !== "string") {
			return input;
		}
		const output = parseFloat(input.replace(/,/g, ""));

		if (!isNaN(output)) {
			return output;
		} else {
			return input;
		}
	}

	deactivatePihole(intSeconds){
		let timeOff = "";
		if (intSeconds) {
			timeOff = "=" + intSeconds;
		}

		const httpOptions = {
			url: "http://" + this.config.piholeIP + "/admin/api.php?disable" + timeOff + "&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true
		};
		const httpsOptions = {
			url: "https://" + this.config.piholeIP + "/admin/api.php?disable" + timeOff + "&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true,
			rejectUnauthorized: bolReject/*,
			ca: ca*/
		};

		let reqOptions;
		if (this.config.piholeHttps === true) {
			reqOptions = httpsOptions;
		} else {
			reqOptions = httpOptions;
		}

		request(reqOptions, function(error, response) {
			if (!error && response.statusCode == 200) {
				//everything okay
				this.log.info("pi-hole deactivated");
			} else {
				this.log.error(error);
			}
		});

	}

	activatePihole(){	
		const httpOptions = {
			url: "http://" + adapter.config.piholeIP + "/admin/api.php?enable&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true
		};
	
		const httpsOptions = {
			url: "https://" + adapter.config.piholeIP + "/admin/api.php?enable&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true,
			rejectUnauthorized: bolReject/*,
			ca: ca*/
		};
	
		let reqOptions;
		if (adapter.config.piholeHttps === true) {
			reqOptions = httpsOptions;
		} else {
			reqOptions = httpOptions;
		}
		
		request(reqOptions, function(error, response) {
			if (!error && response.statusCode == 200) {
				//everything okay
				adapter.log.info("pi-hole activated");
			} else {
				adapter.log.error(error);
			}
		});
	}

	getPiholeValues(strURL) {
		const httpOptions = {
			uri: "http://" + adapter.config.piholeIP + "/admin/api.php?" + strURL + "&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true
		};
	
		const httpsOptions = {
			uri: "https://" + adapter.config.piholeIP + "/admin/api.php?" + strURL + "&auth=" + adapter.config.piholeToken,
			method: "GET",
			json: true,
			rejectUnauthorized: bolReject/*,
			ca: ca*/
		};
	
		let reqOptions;
		if (adapter.config.piholeHttps === true) {
			reqOptions = httpsOptions;
		} else {
			reqOptions = httpOptions;
		}
		
		request(reqOptions, function(error, response, content) {
			if (!error && response.statusCode == 200) {
			//create channel for each specific url
				adapter.setObjectNotExists(
					strURL, {
						common: {
							name: strURL,
						},
						type: "channel"
					}
				);
				
				for (const i in content) {
					if (typeof(content[i]) !== "object") {
						if (content.hasOwnProperty(i)) {
							adapter.setObjectNotExists(
								strURL + "." + i, {
									type: "state",
									common: {
										name: i,
										type: typeof(string2number(content[i])),
										read: true,
										write: false,
										unit: "",
										role: "value"
									},
									native: {}
								}, function() {
									adapter.setState(
										strURL + "." + i,
										{val: string2number(content[i]), ack: true}
									)
								}	
							);
						}
					} else {
						if (content.hasOwnProperty(i)) {
							adapter.setObjectNotExists(
								strURL + "." + i, {
									common: {
										name: i,
									},
									type: "channel"
								}
							);
							
							for (const j in content[i]) {
								if (typeof(content[i][j]) !== "object") {
									if(strURL == "topItems" || strURL == "getQuerySources" || strURL == "overTimeData10mins" || strURL == "getForwardDestinations") {
										
										adapter.setObjectNotExists(
											strURL + "." + i + ".data-table", {
												type: "state",
												common: {
													name: "data-table",
													type: "string",
													read: true,
													write: false,
													unit: "",
													role: "table"
												},
												native: {}
											}, function() {
												adapter.setState(
													strURL + "." + i + ".data-table",
													{val: "[" + JSON.stringify(content[i]) + "]", ack: true}
												)
											}
										);
									} else {
										adapter.setObjectNotExists(
											strURL + "." + i + "." + j, {
												type: "state",
												common: {
													name: i,
													type: typeof(string2number(content[i][j])),
													read: true,
													write: false,
													unit: "",
													role: "value"
												},
												native: {}
											}, function() {
												adapter.setState(
													strURL + "." + i + "." + j,
													{val: string2number(content[i][j]), ack: true}
												)
											}
										);
									}
								} else {
									if (content[i].hasOwnProperty(j)) {
										adapter.setObjectNotExists(
											strURL + "." + i + "." + j, {
												common: {
													name: j,
												},
												type: "channel"
											}
										);
	
										for (const k in content[i][j]) {
											if (typeof(content[i][j][k]) !== "object") {
												adapter.setObjectNotExists(
													strURL + "." + i + "." + j + "." + k, {
														type: "state",
														common: {
															name: k,
															type: typeof(string2number(content[i][j][k])),
															read: true,
															write: false,
															unit: "",
															role: "value"
														},
														native: {}
													}, function() {
														adapter.setState(
															strURL + "." + i + "." + j + "." + k,
															{val: string2number(content[i][j][k]), ack: true}
														)
													}
												);
											}
										}
									}
								}
							}
						}
					}
				}
	
			} else {
				adapter.log.error(error);
			}
		});
	}

	}


	// If you need to accept messages in your adapter, uncomment the following block and the corresponding line in the constructor.
	// /**
	//  * Some message was sent to this instance over message box. Used by email, pushover, text2speech, ...
	//  * Using this method requires "common.messagebox" property to be set to true in io-package.json
	//  * @param {ioBroker.Message} obj
	//  */
	// onMessage(obj) {
	// 	if (typeof obj === "object" && obj.message) {
	// 		if (obj.command === "send") {
	// 			// e.g. send email or pushover or whatever
	// 			this.log.info("send command");

	// 			// Send response in callback if required
	// 			if (obj.callback) this.sendTo(obj.from, obj.command, "Message received", obj.callback);
	// 		}
	// 	}
	// }



}

if (require.main !== module) {
	// Export the constructor in compact mode
	/**
	 * @param {Partial<utils.AdapterOptions>} [options={}]
	 */
	module.exports = (options) => new PiHole2(options);
} else {
	// otherwise start the instance directly
	new PiHole2();
}