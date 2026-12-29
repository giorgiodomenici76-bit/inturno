// InTurno per Windows: una finestra che mostra i file dell'app contenuti nel pacchetto (cartella «app»).
// Non carica nulla dal sito. I dati restano nella cartella locale dell'app, su questo PC.
using System;
using System.Diagnostics;
using System.Drawing;
using System.Globalization;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Threading.Tasks;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace InTurno
{
    static class Programma
    {
        // Indirizzo interno, non esiste su Internet. NON cambiarlo mai: i dati salvati sono legati a questo nome.
        public const string Host = "inturno.example";
        public const string Inizio = "https://" + Host + "/index.html";

        public static readonly bool Italiano = CultureInfo.CurrentUICulture.TwoLetterISOLanguageName == "it";
        public static string T(string it, string en) => Italiano ? it : en;

        [STAThread]
        static void Main()
        {
            using (var unica = new Mutex(true, @"Local\JD76.InTurno", out bool prima))
            {
                if (!prima) { MostraFinestraAperta(); return; }
                Application.EnableVisualStyles();
                Application.SetCompatibleTextRenderingDefault(false);
                Application.Run(new Finestra(Inizio, true));
            }
        }

        static void MostraFinestraAperta()
        {
            using (var io = Process.GetCurrentProcess())
                foreach (var p in Process.GetProcessesByName(io.ProcessName))
                    using (p)
                        if (p.Id != io.Id && p.SessionId == io.SessionId && p.MainWindowHandle != IntPtr.Zero)
                        {
                            if (Win.IsIconic(p.MainWindowHandle)) Win.ShowWindow(p.MainWindowHandle, 9);
                            Win.SetForegroundWindow(p.MainWindowHandle);
                            return;
                        }
        }

        /// <summary>Cartella dei dati. Nell'app dello Store Windows la elimina con la disinstallazione.</summary>
        public static string CartellaDati()
        {
            var locale = Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
            int n = 0;
            if (Win.GetCurrentPackageFamilyName(ref n, null) == 122 /* ERROR_INSUFFICIENT_BUFFER: siamo in un pacchetto */)
            {
                var nome = new StringBuilder(n);
                if (Win.GetCurrentPackageFamilyName(ref n, nome) == 0)
                    return Path.Combine(locale, "Packages", nome.ToString(), "LocalState");
            }
            return Path.Combine(locale, "InTurno");
        }

        /// <summary>Apre un collegamento fuori dall'app: browser, WhatsApp o programma di posta.</summary>
        public static void ApriFuori(string indirizzo)
        {
            if (!Uri.TryCreate(indirizzo, UriKind.Absolute, out var u)) return;
            if (u.Scheme != "https" && u.Scheme != "http" && u.Scheme != "mailto") return;
            // I turni della versione di prima sono in Edge: la pagina di recupero va aperta lì, non in un altro browser.
            var recupero = u.Host == "giorgiodomenici76-bit.github.io" && u.Query == "?sposta";
            try { Process.Start(new ProcessStartInfo((recupero ? "microsoft-edge:" : "") + indirizzo) { UseShellExecute = true }); }
            catch (Exception)
            {
                MessageBox.Show(T("Windows non ha trovato un programma per aprire questo collegamento.",
                                  "Windows could not find a program to open this link."), "InTurno");
            }
        }
    }

    sealed class Finestra : Form
    {
        static Task<CoreWebView2Environment> ambiente;
        readonly WebView2 vista = new WebView2 { Dock = DockStyle.Fill };
        readonly bool principale;
        readonly string indirizzo;
        bool salvato, chiusura;

        public Finestra(string indirizzo, bool principale)
        {
            this.indirizzo = indirizzo;
            this.principale = principale;
            var scuro = TemaScuro();
            Text = "InTurno";
            Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
            AutoScaleMode = AutoScaleMode.Dpi;
            BackColor = scuro ? Color.FromArgb(15, 18, 24) : Color.FromArgb(246, 247, 251);
            vista.DefaultBackgroundColor = BackColor;
            StartPosition = FormStartPosition.CenterScreen;
            MinimumSize = new Size(480, 400);
            var area = Screen.PrimaryScreen.WorkingArea;
            Size = principale ? new Size(Math.Min(1360, area.Width), Math.Min(860, area.Height))
                              : new Size(Math.Min(820, area.Width), Math.Min(760, area.Height));
            if (principale) RipristinaPosizione();
            if (scuro) { int si = 1; Win.DwmSetWindowAttribute(Handle, 20, ref si, 4); }
            Controls.Add(vista);
            Load += async (s, e) => await Avvia();
        }

        static bool TemaScuro()
        {
            try
            {
                return Microsoft.Win32.Registry.GetValue(
                    @"HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Themes\Personalize", "AppsUseLightTheme", 1) is int v && v == 0;
            }
            catch (Exception) { return false; }
        }

        async Task Avvia()
        {
            try
            {
                if (ambiente == null) ambiente = CoreWebView2Environment.CreateAsync(null, Path.Combine(Programma.CartellaDati(), "WebView2"));
                await vista.EnsureCoreWebView2Async(await ambiente);
            }
            catch (WebView2RuntimeNotFoundException)
            {
                if (MessageBox.Show(Programma.T(
                        "Per funzionare InTurno usa WebView2, un componente gratuito di Windows che su questo PC manca. Aprire la pagina Microsoft per installarlo?",
                        "InTurno needs WebView2, a free Windows component that is missing on this PC. Open the Microsoft page to install it?"),
                        "InTurno", MessageBoxButtons.YesNo) == DialogResult.Yes)
                    Programma.ApriFuori("https://go.microsoft.com/fwlink/p/?LinkId=2124703");
                salvato = true; Close(); return;
            }
            catch (Exception e)
            {
                MessageBox.Show(Programma.T("InTurno non riesce ad aprirsi. Riavvia il PC e riprova.", "InTurno could not start. Restart your PC and try again.")
                                + "\n\n" + e.Message, "InTurno");
                salvato = true; Close(); return;
            }
            if (IsDisposed) return;

            var web = vista.CoreWebView2;
            web.SetVirtualHostNameToFolderMapping(Programma.Host, Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "app"),
                                                  CoreWebView2HostResourceAccessKind.DenyCors);
            web.Settings.AreDevToolsEnabled = false;
            web.Settings.IsStatusBarEnabled = false;
            web.Settings.IsGeneralAutofillEnabled = false;
            web.Settings.IsPasswordAutosaveEnabled = false;
            web.Settings.IsReputationCheckingRequired = false; // nessuna richiesta a servizi esterni
            web.NavigationStarting += (s, e) =>
            {
                if (Interno(e.Uri)) return;
                e.Cancel = true;
                if (e.IsUserInitiated) Programma.ApriFuori(e.Uri);
            };
            web.NewWindowRequested += (s, e) =>
            {
                e.Handled = true;
                if (Interno(e.Uri)) new Finestra(e.Uri, false).Show(this);
                else Programma.ApriFuori(e.Uri);
            };
            web.ProcessFailed += (s, e) =>
            {
                if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.RenderProcessExited) web.Reload();
                else if (e.ProcessFailedKind == CoreWebView2ProcessFailedKind.BrowserProcessExited)
                {
                    MessageBox.Show(Programma.T("InTurno si è interrotto. Riaprilo: i turni già salvati ci sono ancora.",
                                                "InTurno stopped working. Open it again: the shifts already saved are still there."), "InTurno");
                    salvato = true; Close();
                }
            };
            web.Navigate(indirizzo);
        }

        static bool Interno(string indirizzo) =>
            Uri.TryCreate(indirizzo, UriKind.Absolute, out var u) && u.Scheme == "https" && u.Host == Programma.Host;

        /// <summary>Prima di chiudere fa scrivere alla pagina le ultime modifiche, che di norma salva dopo un quarto di secondo.</summary>
        protected override async void OnFormClosing(FormClosingEventArgs e)
        {
            base.OnFormClosing(e);
            if (e.Cancel || salvato || !principale || vista.CoreWebView2 == null) return;
            e.Cancel = true;
            if (chiusura) return;
            chiusura = true;
            RicordaPosizione();
            try { await Task.WhenAny(vista.CoreWebView2.ExecuteScriptAsync("window.salvaSubito&&salvaSubito()"), Task.Delay(2000)); }
            catch (Exception) { /* la pagina non risponde: si chiude comunque */ }
            salvato = true;
            Close();
        }

        static string FilePosizione => Path.Combine(Programma.CartellaDati(), "finestra.txt");

        void RicordaPosizione()
        {
            try
            {
                var r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
                File.WriteAllText(FilePosizione, string.Join(" ", r.X, r.Y, r.Width, r.Height, WindowState == FormWindowState.Maximized ? 1 : 0));
            }
            catch (Exception) { /* non è importante */ }
        }

        void RipristinaPosizione()
        {
            try
            {
                var n = Array.ConvertAll(File.ReadAllText(FilePosizione).Split(' '), int.Parse);
                var r = new Rectangle(n[0], n[1], n[2], n[3]);
                var visibile = Rectangle.Intersect(Screen.FromRectangle(r).WorkingArea, r);
                if (visibile.Width < 200 || visibile.Height < 200) return; // lo schermo di allora non c'è più
                StartPosition = FormStartPosition.Manual;
                Bounds = r;
                if (n[4] == 1) WindowState = FormWindowState.Maximized;
            }
            catch (Exception) { /* primo avvio o file rovinato: misure normali */ }
        }
    }

    static class Win
    {
        [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] public static extern int GetCurrentPackageFamilyName(ref int lunghezza, StringBuilder nome);
        [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
        [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr h, int comando);
        [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
        [DllImport("dwmapi.dll")] public static extern int DwmSetWindowAttribute(IntPtr h, int attributo, ref int valore, int dimensione);
    }
}
