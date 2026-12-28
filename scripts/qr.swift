import Foundation
import CoreImage
import AppKit
let f=CIFilter(name:"CIQRCodeGenerator")!
let url=CommandLine.arguments[1]
f.setValue(Data(url.utf8),forKey:"inputMessage")
f.setValue("M",forKey:"inputCorrectionLevel")
let i=f.outputImage!
let rect=i.extent.insetBy(dx:-4,dy:-4)
let white=CIImage(color:.white).cropped(to:rect)
let result=i.composited(over:white).transformed(by:CGAffineTransform(scaleX:24,y:24))
let ctx=CIContext(options:[.useSoftwareRenderer:true])
let file=URL(fileURLWithPath:CommandLine.arguments[2])
let b=NSBitmapImageRep(cgImage:ctx.createCGImage(result,from:result.extent)!)
try b.representation(using:.png,properties:[:])!.write(to:file)
let reader=CIDetector(ofType:CIDetectorTypeQRCode,context:ctx,options:[CIDetectorAccuracy:CIDetectorAccuracyHigh])!
precondition((reader.features(in:CIImage(contentsOf:file)!).first as? CIQRCodeFeature)?.messageString == url)
print("Verified",url)
