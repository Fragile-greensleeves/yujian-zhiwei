import AppKit
import WebKit
let app=NSApplication.shared
app.setActivationPolicy(.prohibited)
let args=CommandLine.arguments
let size=NSSize(width:Double(args[5])!,height:Double(args[6])!)
class Poster:NSObject,WKNavigationDelegate,WKScriptMessageHandler{
    var wk:WKWebView!
    func userContentController(_ userContentController:WKUserContentController,didReceive msg:WKScriptMessage){print(msg.body)}
    func launch(){
        let cfg=WKWebViewConfiguration()
        cfg.websiteDataStore = .nonPersistent()
        if args.count>7 && args[7]=="static"{cfg.defaultWebpagePreferences.allowsContentJavaScript=false}
        let injected="""
        window.addEventListener('error',e=>window.webkit.messageHandlers.log.postMessage(String(e.message)+' line '+e.lineno))
        window.poster=true
        """
        cfg.userContentController.addUserScript(WKUserScript(source:injected,injectionTime:.atDocumentStart,forMainFrameOnly:true))
        cfg.userContentController.add(self,name:"log")
        wk=WKWebView(frame:NSRect(origin:.zero,size:size),configuration:cfg)
        wk.navigationDelegate=self
        let file=URL(fileURLWithPath:args[1]).standardizedFileURL
        if args[1].hasPrefix("http://127.0.0.1:"){wk.load(URLRequest(url:URL(string:args[1])!))}else{wk.loadFileURL(file,allowingReadAccessTo:file)}
    }
    func webView(_ webView:WKWebView,didFinish navigation:WKNavigation!){
        DispatchQueue.main.asyncAfter(deadline:.now()+0.3){
            let js=args.count>4 ? args[4]:"''"
            self.wk.evaluateJavaScript(js){ r,err in
                print(r ?? "",(err as NSError?)?.userInfo ?? [:])
                DispatchQueue.main.asyncAfter(deadline:.now()+2.4){self.draw()}
            }
        }
    }
    func draw(){
        let cfg=WKSnapshotConfiguration()
        cfg.snapshotWidth=NSNumber(value:Double(args[3])!)
        wk.takeSnapshot(with:cfg){image,err in
            guard let image=image,let cg=image.cgImage(forProposedRect:nil,context:nil,hints:nil) else{print(err as Any);exit(1)}
            print(cg.width,cg.height)
            try! NSBitmapImageRep(cgImage:cg).representation(using:.png,properties:[:])!.write(to:URL(fileURLWithPath:args[2]))
            exit(0)
        }
    }
}
let p=Poster();p.launch()
DispatchQueue.main.asyncAfter(deadline:.now()+15){exit(2)}
app.run()
