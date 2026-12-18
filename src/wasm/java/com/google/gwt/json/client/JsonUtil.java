package com.google.gwt.json.client;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSObject;
import org.teavm.jso.core.JSMapLike;
import org.teavm.jso.json.JSON;

final class JsonUtil {
    private JsonUtil() {
    }

    static String stringify(final JSObject value) {
        return value == null ? "null" : JSON.stringify(value);
    }

    @JSBody(script = "return null;")
    static native JSObject nullValue();

    @JSBody(params = { "a", "b" }, script = "return a === b;")
    static native boolean sameRef(JSObject a, JSObject b);

    // Keep identities local to this engine without retaining or modifying graph objects.
    private static final JSObject IDENTITIES = createIdentities();

    @JSBody(script = "return { ids: new WeakMap(), next: 1 };")
    private static native JSObject createIdentities();

    static int identityHash(final JSObject object) {
        return identityHash(IDENTITIES, object);
    }

    @JSBody(params = { "state", "object" }, script =
            "if (!state.ids.has(object)) state.ids.set(object, state.next++);"
                    + "return state.ids.get(object);")
    private static native int identityHash(JSObject state, JSObject object);

    @JSBody(params = { "object", "key" }, script = "delete object[key];")
    static native void deleteProperty(JSMapLike<JSObject> object, String key);
}
