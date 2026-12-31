package com.hyderabadwestzone.propertyleads;

import android.app.Activity;
import android.app.DownloadManager;
import android.content.Intent;
import android.content.ContentValues;
import android.graphics.Color;
import android.net.Uri;
import android.os.Bundle;
import android.os.Build;
import android.provider.MediaStore;
import android.util.Base64;
import android.webkit.JavascriptInterface;
import java.io.OutputStream;
import java.io.File;
import java.io.FileOutputStream;
import android.os.Environment;
import android.view.Gravity;
import android.view.View;
import android.webkit.SslErrorHandler;
import android.webkit.CookieManager;
import android.webkit.DownloadListener;
import android.webkit.URLUtil;
import android.net.http.SslError;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.widget.Button;
import android.widget.FrameLayout;
import android.widget.LinearLayout;
import android.widget.ProgressBar;
import android.widget.TextView;
import android.widget.Toast;

public class MainActivity extends Activity {
    private static final String HOME = "https://hyderabad-west-zone-properties.mohammadzakeer444.workers.dev/crm.html";
    private static final String HOST = "hyderabad-west-zone-properties.mohammadzakeer444.workers.dev";
    private WebView webView;
    private volatile String currentPageUrl = "";
    private ProgressBar progress;
    private LinearLayout errorPanel;

    @Override public void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(Color.rgb(8, 29, 59));
        getWindow().setNavigationBarColor(Color.rgb(8, 29, 59));

        FrameLayout root = new FrameLayout(this);
        webView = new WebView(this);
        root.addView(webView, new FrameLayout.LayoutParams(-1, -1));

        progress = new ProgressBar(this, null, android.R.attr.progressBarStyleHorizontal);
        progress.setMax(100);
        FrameLayout.LayoutParams progressParams = new FrameLayout.LayoutParams(-1, dp(3), Gravity.TOP);
        root.addView(progress, progressParams);

        errorPanel = new LinearLayout(this);
        errorPanel.setOrientation(LinearLayout.VERTICAL);
        errorPanel.setGravity(Gravity.CENTER);
        errorPanel.setPadding(dp(28), dp(28), dp(28), dp(28));
        errorPanel.setBackgroundColor(Color.WHITE);
        TextView errorTitle = new TextView(this);
        errorTitle.setText("Unable to load CRM");
        errorTitle.setTextColor(Color.rgb(8, 29, 59));
        errorTitle.setTextSize(21);
        errorTitle.setGravity(Gravity.CENTER);
        TextView errorText = new TextView(this);
        errorText.setText("Please check your internet connection and try again.");
        errorText.setTextColor(Color.DKGRAY);
        errorText.setTextSize(15);
        errorText.setGravity(Gravity.CENTER);
        errorText.setPadding(0, dp(12), 0, dp(20));
        Button retry = new Button(this);
        retry.setText("Try Again");
        retry.setOnClickListener(v -> loadHome());
        errorPanel.addView(errorTitle);
        errorPanel.addView(errorText);
        errorPanel.addView(retry);
        errorPanel.setVisibility(View.GONE);
        root.addView(errorPanel, new FrameLayout.LayoutParams(-1, -1));
        setContentView(root);

        WebSettings settings = webView.getSettings();
        settings.setJavaScriptEnabled(true);
        webView.addJavascriptInterface(new CsvDownloadBridge(), "AndroidDownloads");
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setSupportMultipleWindows(true);

        webView.setWebChromeClient(new WebChromeClient() {
            @Override public void onProgressChanged(WebView view, int value) {
                progress.setProgress(value);
                progress.setVisibility(value >= 100 ? View.GONE : View.VISIBLE);
            }
            @Override public boolean onCreateWindow(WebView view, boolean isDialog, boolean isUserGesture, android.os.Message resultMsg) {
                WebView popup = new WebView(MainActivity.this);
                popup.setWebViewClient(new WebViewClient() {
                    @Override public boolean shouldOverrideUrlLoading(WebView child, WebResourceRequest request) {
                        routePopup(request.getUrl());
                        child.destroy();
                        return true;
                    }
                    @Override public boolean shouldOverrideUrlLoading(WebView child, String url) {
                        routePopup(Uri.parse(url));
                        child.destroy();
                        return true;
                    }
                });
                WebView.WebViewTransport transport = (WebView.WebViewTransport) resultMsg.obj;
                transport.setWebView(popup);
                resultMsg.sendToTarget();
                return true;
            }
            private void routePopup(Uri uri) {
                if ("https".equalsIgnoreCase(uri.getScheme()) && HOST.equalsIgnoreCase(uri.getHost())) {
                    webView.loadUrl(uri.toString());
                } else if ("https".equalsIgnoreCase(uri.getScheme()) || "tel".equalsIgnoreCase(uri.getScheme())) {
                    openExternal(uri);
                }
            }
        });

        webView.setDownloadListener((url, userAgent, contentDisposition, mimeType, contentLength) -> {
            Uri downloadUri = Uri.parse(url);
            if (!"https".equalsIgnoreCase(downloadUri.getScheme()) || !HOST.equalsIgnoreCase(downloadUri.getHost())) {
                Toast.makeText(this, "Only secure CRM downloads are allowed.", Toast.LENGTH_LONG).show();
                return;
            }
            try {
                String fileName = URLUtil.guessFileName(url, contentDisposition, mimeType);
                fileName = fileName.replaceAll("[^A-Za-z0-9._-]", "_");
                if (fileName.isEmpty()) fileName = "crm-backup.csv";
                DownloadManager.Request request = new DownloadManager.Request(downloadUri);
                String cookies = CookieManager.getInstance().getCookie(url);
                if (cookies != null && !cookies.isEmpty()) request.addRequestHeader("Cookie", cookies);
                if (userAgent != null && !userAgent.isEmpty()) request.addRequestHeader("User-Agent", userAgent);
                if (mimeType != null && !mimeType.isEmpty()) request.setMimeType(mimeType);
                request.setTitle(fileName);
                request.setDescription("Downloading CRM backup");
                request.setNotificationVisibility(DownloadManager.Request.VISIBILITY_VISIBLE_NOTIFY_COMPLETED);
                request.setAllowedOverMetered(true);
                request.setDestinationInExternalPublicDir(Environment.DIRECTORY_DOWNLOADS, fileName);
                DownloadManager manager = (DownloadManager) getSystemService(DOWNLOAD_SERVICE);
                if (manager == null) throw new IllegalStateException("Download service unavailable");
                manager.enqueue(request);
                Toast.makeText(this, "CRM backup download started.", Toast.LENGTH_SHORT).show();
            } catch (Exception e) {
                Toast.makeText(this, "Unable to start download. Please try again.", Toast.LENGTH_LONG).show();
            }
        });

        webView.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return route(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return route(Uri.parse(url));
            }
            private boolean route(Uri uri) {
                if ("https".equalsIgnoreCase(uri.getScheme()) && HOST.equalsIgnoreCase(uri.getHost())) return false;
                if ("tel".equalsIgnoreCase(uri.getScheme()) || "https".equalsIgnoreCase(uri.getScheme())) {
                    openExternal(uri);
                    return true;
                }
                return true;
            }
            @Override public void onPageStarted(WebView view, String url, android.graphics.Bitmap favicon) {
                Uri pageUri = Uri.parse(url);
                currentPageUrl = "https".equalsIgnoreCase(pageUri.getScheme()) && HOST.equalsIgnoreCase(pageUri.getHost()) ? url : "";
                errorPanel.setVisibility(View.GONE);
                progress.setVisibility(View.VISIBLE);
            }
            @Override public void onPageFinished(WebView view, String url) {
                progress.setVisibility(View.GONE);
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, android.webkit.WebResourceError error) {
                if (request.isForMainFrame()) {
                    progress.setVisibility(View.GONE);
                    errorPanel.setVisibility(View.VISIBLE);
                }
            }
            @Override public void onReceivedSslError(WebView view, SslErrorHandler handler, SslError error) {
                handler.cancel();
                progress.setVisibility(View.GONE);
                errorPanel.setVisibility(View.VISIBLE);
            }
        });

        if (savedInstanceState == null) loadHome();
        else webView.restoreState(savedInstanceState);
    }

    private final class CsvDownloadBridge {
        @JavascriptInterface
        public boolean saveCsv(String encoded, String requestedName) {
            try {
                if (encoded == null || encoded.length() > 16 * 1024 * 1024 || webView == null) {
                    throw new IllegalArgumentException("Invalid CSV data");
                }
                Uri page = Uri.parse(currentPageUrl);
                String path = page.getPath() == null ? "" : page.getPath();
                if (!"https".equalsIgnoreCase(page.getScheme()) || !HOST.equalsIgnoreCase(page.getHost())
                        || !("/crm.html".equals(path) || "/partner.html".equals(path))) {
                    throw new SecurityException("CSV export is only allowed from the CRM pages");
                }
                String fileName = requestedName == null ? "crm-backup.csv"
                        : requestedName.replaceAll("[^A-Za-z0-9._-]", "_");
                if (!fileName.toLowerCase(java.util.Locale.ROOT).endsWith(".csv")) fileName = "crm-backup.csv";
                byte[] bytes = Base64.decode(encoded, Base64.DEFAULT);
                if (bytes.length > 12 * 1024 * 1024) throw new IllegalArgumentException("CSV file is too large");
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    ContentValues values = new ContentValues();
                    values.put(MediaStore.Downloads.DISPLAY_NAME, fileName);
                    values.put(MediaStore.Downloads.MIME_TYPE, "text/csv");
                    values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
                    values.put(MediaStore.Downloads.IS_PENDING, 1);
                    Uri target = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
                    if (target == null) throw new IllegalStateException("Could not create download file");
                    try (OutputStream output = getContentResolver().openOutputStream(target)) {
                        if (output == null) throw new IllegalStateException("Could not open download file");
                        output.write(bytes);
                    }
                    ContentValues ready = new ContentValues();
                    ready.put(MediaStore.Downloads.IS_PENDING, 0);
                    getContentResolver().update(target, ready, null, null);
                } else {
                    File directory = getExternalFilesDir(Environment.DIRECTORY_DOWNLOADS);
                    if (directory == null || (!directory.exists() && !directory.mkdirs())) {
                        throw new IllegalStateException("Download folder unavailable");
                    }
                    try (FileOutputStream output = new FileOutputStream(new File(directory, fileName))) {
                        output.write(bytes);
                    }
                }
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q
                                ? "CRM backup saved in Downloads."
                                : "CRM backup saved in app Downloads storage.",
                        Toast.LENGTH_LONG).show());
                return true;
            } catch (Exception error) {
                runOnUiThread(() -> Toast.makeText(MainActivity.this,
                        "Unable to save CRM backup. Please try again.", Toast.LENGTH_LONG).show());
                return false;
            }
        }
    }

    private void loadHome() {
        errorPanel.setVisibility(View.GONE);
        progress.setVisibility(View.VISIBLE);
        webView.loadUrl(HOME);
    }

    private void openExternal(Uri uri) {
        try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
        catch (Exception e) {
            Toast.makeText(this, "No app available to open this link.", Toast.LENGTH_SHORT).show();
        }
    }

    private int dp(int value) {
        return (int) (value * getResources().getDisplayMetrics().density + 0.5f);
    }

    @Override protected void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        if (webView != null) webView.saveState(outState);
    }

    @Override public void onBackPressed() {
        if (webView != null && webView.canGoBack()) webView.goBack();
        else super.onBackPressed();
    }

    @Override protected void onDestroy() {
        if (webView != null) { webView.stopLoading(); webView.destroy(); }
        super.onDestroy();
    }
}