package app.jk.tv;

import android.app.Activity;
import android.graphics.Color;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.view.KeyEvent;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import java.util.Locale;

/**
 * The girls' TV app on the Airtel Xstream box. It shows the J & K web app full
 * screen, lends it Android's English voice, and passes the remote's Back key
 * to the app. Everything else (screens, games, data) lives in the web app, so
 * changes reach the TV without installing this file again.
 */
public class MainActivity extends Activity {

    private static final String APP_URL = "https://gauravpadhi-90.github.io/JK-app/tv.html";

    private WebView web;
    private TextToSpeech tts;
    private volatile boolean ttsReady = false;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private boolean offline = false;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);

        web = new WebView(this);
        web.setBackgroundColor(Color.parseColor("#120e2e"));
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setUserAgentString(s.getUserAgentString() + " JKTV/1");

        web.setWebChromeClient(new WebChromeClient());
        web.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return false;
            }

            @Override
            public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (request.isForMainFrame()) showOffline();
            }
        });
        web.addJavascriptInterface(new Voice(), "AndroidTTS");
        web.setFocusable(true);
        web.setFocusableInTouchMode(true);
        setContentView(web);
        web.loadUrl(APP_URL);
        web.requestFocus();

        tts = new TextToSpeech(this, status -> {
            if (status != TextToSpeech.SUCCESS) return;
            int r = tts.setLanguage(new Locale("en", "IN"));
            if (r == TextToSpeech.LANG_MISSING_DATA || r == TextToSpeech.LANG_NOT_SUPPORTED) {
                tts.setLanguage(Locale.UK);
            }
            tts.setSpeechRate(0.9f);
            tts.setPitch(1.05f);
            ttsReady = true;
        });
    }

    private void showOffline() {
        if (offline) return;
        offline = true;
        String html = "<html><body style='margin:0;height:100vh;display:flex;align-items:center;justify-content:center;"
                + "background:#120e2e;color:#fff;font-family:sans-serif;text-align:center'><div>"
                + "<div style='font-size:72px'>&#128246;</div><h1>No internet</h1>"
                + "<p style='font-size:24px'>The TV will try again in a few seconds.</p></div></body></html>";
        web.loadDataWithBaseURL(null, html, "text/html", "utf-8", null);
        handler.postDelayed(() -> {
            offline = false;
            web.loadUrl(APP_URL);
        }, 10000);
    }

    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getKeyCode() == KeyEvent.KEYCODE_BACK) {
            if (event.getAction() == KeyEvent.ACTION_UP) {
                web.evaluateJavascript("(window.__tvBack && window.__tvBack()) ? 'yes' : 'no'", value -> {
                    // The app has nowhere to go back to: leave it running in the background.
                    if (!"\"yes\"".equals(value)) moveTaskToBack(true);
                });
            }
            return true;
        }
        return super.dispatchKeyEvent(event);
    }

    /** window.AndroidTTS in the web app. */
    public class Voice {
        @JavascriptInterface
        public void speak(String text) {
            if (tts != null && ttsReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "jk");
        }

        @JavascriptInterface
        public void stop() {
            if (tts != null) tts.stop();
        }

        @JavascriptInterface
        public boolean ready() {
            return ttsReady;
        }
    }

    @Override
    protected void onPause() {
        super.onPause();
        if (tts != null) tts.stop();
        web.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (tts != null) tts.shutdown();
        web.destroy();
        super.onDestroy();
    }
}
