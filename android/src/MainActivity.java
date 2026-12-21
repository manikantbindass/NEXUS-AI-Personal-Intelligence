package com.manikantbindass.nexus;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Bundle;
import android.view.Gravity;
import android.view.View;
import android.widget.Button;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import android.widget.Toast;
import java.io.IOException;
import java.net.URL;
import javax.net.ssl.HttpsURLConnection;

/** Private data and login stay in the browser. No WebView, imported links or local token store. */
public final class MainActivity extends Activity {
    private static final String SITE = "https://nexus-ai-manikant.vercel.app";
    private static final int INK = 0xff0c1e1b, CARD = 0xff19312b, WHITE = 0xfffff5dc,
        HONEY = 0xffeac682, MINT = 0xffb6eccf, MUTED = 0xffb2c7be;
    private TextView status;
    private boolean checking;

    private int dp(int pixels) {
        return Math.round(pixels * getResources().getDisplayMetrics().density);
    }

    private TextView label(LinearLayout parent, String value, int size, int color, int gap) {
        TextView text = new TextView(this);
        text.setText(value);
        text.setTextSize(size);
        text.setTextColor(color);
        text.setPadding(0, dp(gap), 0, 0);
        parent.addView(text);
        return text;
    }

    private void shortcut(LinearLayout row, String title, String route, boolean primary) {
        Button button = new Button(this);
        button.setText(title);
        button.setAllCaps(false);
        button.setTextSize(primary ? 18 : 15);
        button.setTextColor(primary ? INK : WHITE);
        button.setGravity(Gravity.CENTER_VERTICAL | Gravity.START);
        button.setPadding(dp(16), dp(14), dp(12), dp(14));
        button.setMinHeight(dp(58));
        GradientDrawable tile = new GradientDrawable();
        tile.setColor(primary ? MINT : CARD);
        tile.setCornerRadius(dp(16));
        button.setBackground(tile);
        LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -2, 1);
        params.setMargins(row.getChildCount() == 0 ? 0 : dp(10), dp(10), 0, 0);
        row.addView(button, params);
        button.setOnClickListener(v -> open(route));
    }

    private void open(String route) {
        Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(SITE + "/#" + route));
        intent.addCategory(Intent.CATEGORY_BROWSABLE);
        Bundle options = new Bundle();
        options.putBinder("android.support.customtabs.extra.SESSION", null);
        options.putInt("android.support.customtabs.extra.TOOLBAR_COLOR", INK);
        intent.putExtras(options);
        try {
            startActivity(intent);
        } catch (ActivityNotFoundException unavailable) {
            Toast.makeText(this, "Install a browser to open NEXUS.", Toast.LENGTH_LONG).show();
        }
    }

    private LinearLayout row(LinearLayout parent) {
        LinearLayout children = new LinearLayout(this);
        parent.addView(children, -1, -2);
        return children;
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        ScrollView screen = new ScrollView(this);
        screen.setBackgroundColor(INK);
        screen.setOnApplyWindowInsetsListener((v, insets) -> {
            v.setPadding(insets.getSystemWindowInsetLeft(), insets.getSystemWindowInsetTop(),
                insets.getSystemWindowInsetRight(), insets.getSystemWindowInsetBottom());
            return insets;
        });
        LinearLayout main = new LinearLayout(this);
        main.setOrientation(LinearLayout.VERTICAL);
        main.setPadding(dp(24), dp(20), dp(24), dp(34));
        screen.addView(main);
        label(main, "✦   PERSONAL INTELLIGENCE", 12, HONEY, 12).setLetterSpacing(.15f);
        TextView heading = label(main, "NEXUS AI", 44, WHITE, 20);
        heading.setTypeface(Typeface.SERIF, Typeface.BOLD);
        if (android.os.Build.VERSION.SDK_INT >= 28) heading.setAccessibilityHeading(true);
        status = label(main, "Checking connection…", 14, MINT, 4);
        status.setMinHeight(dp(48));
        status.setAccessibilityLiveRegion(View.ACCESSIBILITY_LIVE_REGION_POLITE);
        status.setOnClickListener(v -> checkService());
        shortcut(row(main), "Open workspace     ↗", "overview", true);
        label(main, "QUICK ACCESS", 12, HONEY, 30).setLetterSpacing(.14f);
        String[][] pairs = {
            {"Assistant", "chat", "Tasks", "tasks"},
            {"GATE", "gate", "RBI", "rbi"},
            {"Career", "career", "Developer", "developer"},
            {"Research", "research", "Knowledge", "knowledge"},
            {"Inbox", "inbox", "Calendar", "calendar"},
            {"Workflows", "workflows", "Approvals", "approvals"}
        };
        for (String[] pair : pairs) {
            LinearLayout line = row(main);
            shortcut(line, pair[0], pair[1], false);
            shortcut(line, pair[2], pair[3], false);
        }
        label(main, "Sign in through your browser to use shortcuts. Your session stays in the browser.", 14, MUTED, 22);
        label(main, "nexus-ai-manikant.vercel.app", 13, MINT, 10);
        setContentView(screen);
    }

    @Override protected void onResume() {
        super.onResume();
        checkService();
    }

    private void checkService() {
        if (checking) return;
        checking = true;
        status.setText("Checking connection…");
        new Thread(() -> {
            HttpsURLConnection connection = null;
            boolean ready = false;
            try {
                connection = (HttpsURLConnection) new URL(SITE + "/v1/auth/identity").openConnection();
                connection.setConnectTimeout(8000);
                connection.setReadTimeout(12000);
                connection.setInstanceFollowRedirects(false);
                connection.setUseCaches(false);
                ready = connection.getResponseCode() == 200 &&
                        String.valueOf(connection.getContentType()).startsWith("application/json");
            } catch (IOException unavailable) {
                // The browser is still accessible if the probe times out.
            } finally {
                if (connection != null) connection.disconnect();
            }
            final boolean online = ready;
            runOnUiThread(() -> {
                checking = false;
                if (isDestroyed()) return;
                status.setTextColor(online ? MINT : HONEY);
                status.setText(online ? "●  Online   ·   Tap to recheck" : "Connection unavailable   ·   Retry");
            });
        }).start();
    }
}
