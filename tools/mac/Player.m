// An offline player for the bundled game. Playback permission is local to
// this single WKWebView and does not change any browser or system settings.
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

@interface Player : NSObject <NSApplicationDelegate, WKNavigationDelegate, WKScriptMessageHandler>
@property(strong) NSWindow *window;
@property(strong) WKWebView *game;
@property(strong) NSURL *page;
@property BOOL checking;
@end

@implementation Player

- (void)applicationDidFinishLaunching:(NSNotification *)notification {
    self.checking = [NSProcessInfo.processInfo.arguments containsObject:@"--self-test"];
    self.page = [NSBundle.mainBundle URLForResource:@"broadcast" withExtension:@"html"];
    WKWebViewConfiguration *config = [WKWebViewConfiguration new];
    config.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;
    if (@available(macOS 12.3, *)) config.preferences.elementFullscreenEnabled = YES;
    if (self.checking) {
        // The test observes the Web Audio graph inside the document without
        // injecting a click, starting a source, or resuming the context.
        config.websiteDataStore = WKWebsiteDataStore.nonPersistentDataStore;
        [config.userContentController addScriptMessageHandler:self name:@"test"];
        NSString *check = @"(() => {"
           "const report=x=>window.webkit.messageHandlers.test.postMessage(x);"
           "report('status: document started');"
           "function logState(){report('status: '+JSON.stringify({loaded:typeof loaded!=='undefined'&&loaded,"
           "title:document.getElementById('sound')?.dataset.playing,hidden:document.hidden,focus:document.hasFocus(),"
           "context:audio?.ctx?.state,volume:audio?.levels,ready:!!window.cupBroadcast,hasBus:!!audio?.musicBus}));}"
           "addEventListener('load',logState);setInterval(logState,1700);"
           "addEventListener('error',e=>report('Error '+e.message));"
           "let analyser, frames=0; const samples=new Float32Array(2048);"
           "const timer=setInterval(()=>{"
           " if(!window.cupBroadcast||typeof audio==='undefined'||!audio?.musicBus)return;"
           " if(!analyser){analyser=audio.ctx.createAnalyser();audio.musicBus.connect(analyser)}"
           " analyser.getFloatTimeDomainData(samples);"
           " const peak=Math.max(...samples.map(Math.abs));"
           " if(peak>.005&&++frames===5){clearInterval(timer);"
           " report([document.getElementById('sound').dataset.playing,audio.ctx.state,state,"
           "    navigator.userActivation?.hasBeenActive,peak,gl.drawingBufferWidth].join('|'))}"
           "},100);"
           "setTimeout(()=>report('Timed out '+document.getElementById('sound')?.dataset.playing+' '+"
           " document.getElementById('go')?.textContent+' '+document.getElementById('mix')?.innerText),17000)"
           "})();";
        [config.userContentController addUserScript:[[WKUserScript alloc] initWithSource:check
          injectionTime:WKUserScriptInjectionTimeAtDocumentStart forMainFrameOnly:YES]];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, 22*NSEC_PER_SEC),dispatch_get_main_queue(),^{
            fprintf(stderr, "Game startup timed out\n");exit(1);
        });
    }
    NSRect desktop = NSScreen.mainScreen.visibleFrame;
    NSRect frame=NSMakeRect(0,0,MIN(1360,desktop.size.width*.92),MIN(820,desktop.size.height*.89));
    self.window=[[NSWindow alloc] initWithContentRect:frame styleMask:
        NSWindowStyleMaskTitled|NSWindowStyleMaskClosable|NSWindowStyleMaskMiniaturizable|NSWindowStyleMaskResizable
        backing:NSBackingStoreBuffered defer:NO];
    self.window.title=@"Raindrop Racing";
    self.window.releasedWhenClosed=NO;
    self.window.contentMinSize=NSMakeSize(660,420);
    self.window.collectionBehavior=NSWindowCollectionBehaviorFullScreenPrimary;
    self.window.backgroundColor=[NSColor colorWithSRGBRed:.05 green:.10 blue:.15 alpha:1];
    self.game=[[WKWebView alloc] initWithFrame:frame configuration:config];
    self.game.navigationDelegate=self;
    self.window.contentView=self.game;
    [self.window center];
    NSMenu *bar=[NSMenu new];
    NSMenuItem *app=[bar addItemWithTitle:@"Raindrop Racing" action:nil keyEquivalent:@""];
    app.submenu=[[NSMenu alloc] initWithTitle:@"Raindrop Racing"];
    [app.submenu addItemWithTitle:@"Hide Raindrop Racing" action:@selector(hide:) keyEquivalent:@"h"];
    [app.submenu addItemWithTitle:@"Quit Raindrop Racing" action:@selector(terminate:) keyEquivalent:@"q"];
    NSMenuItem *menu=[bar addItemWithTitle:@"Window" action:nil keyEquivalent:@""];
    menu.submenu=[[NSMenu alloc] initWithTitle:@"Window"];
    [menu.submenu addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [menu.submenu addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    NSMenuItem *full=[menu.submenu addItemWithTitle:@"Toggle Full Screen" action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    full.keyEquivalentModifierMask=NSEventModifierFlagCommand|NSEventModifierFlagControl;
    NSApp.mainMenu=bar;
    [self.window makeKeyAndOrderFront:nil];
    [NSApp activateIgnoringOtherApps:YES];
    [self.window makeFirstResponder:self.game];
    [self.game loadFileURL:self.page allowingReadAccessToURL:self.page];
}

- (void)webView:(WKWebView *)view decidePolicyForNavigationAction:(WKNavigationAction *)action
        decisionHandler:(void (^)(WKNavigationActionPolicy))decide {
    BOOL allowed = [action.request.URL.absoluteURL isEqual:self.page.absoluteURL];
    if(self.checking) fprintf(stderr, "Loading bundled page: %s\n",allowed?"yes":"no");
    decide(allowed ? WKNavigationActionPolicyAllow : WKNavigationActionPolicyCancel);
}
- (void)userContentController:(WKUserContentController *)controller didReceiveScriptMessage:(WKScriptMessage *)message {
    NSString *text=[message.body description];
    fprintf(stderr,"%s\n",text.UTF8String);
    if([text hasPrefix:@"status:"])return;
    exit([text hasPrefix:@"The Comeback|running|ready|false|"] ? 0 : 1);
}
- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)sender { return YES; }
@end

int main(int argc, const char **argv) {
    @autoreleasepool {
        NSApplication *app=NSApplication.sharedApplication;
        [app setActivationPolicy:NSApplicationActivationPolicyRegular];
        __attribute__((objc_precise_lifetime)) Player *delegate=[Player new];
        app.delegate=delegate;
        [app run];
        (void)delegate;
    }
    return 0;
}
