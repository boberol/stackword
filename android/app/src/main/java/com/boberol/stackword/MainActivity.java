package com.boberol.stackword;

import android.os.Bundle;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        // Back button: the game closes an open sheet or goes back one screen (window.stackwordBack).
        // Only when it has nothing to close (home screen) does Android's normal back run and leave the app.
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                if (getBridge() == null || getBridge().getWebView() == null) {
                    leave();
                    return;
                }
                getBridge().getWebView().evaluateJavascript(
                    "(function(){try{return !!(window.stackwordBack&&window.stackwordBack());}catch(e){return false;}})()",
                    result -> {
                        if (!"true".equals(result)) leave();
                    }
                );
            }

            private void leave() {
                setEnabled(false);
                getOnBackPressedDispatcher().onBackPressed();
                setEnabled(true);
            }
        });
    }
}
