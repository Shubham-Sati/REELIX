// REELIX clip check (P5, 30 Nov 2026): does a Wan clip keep its first frame's subject? Apple Vision, offline, free.
//   clipcheck <first.png> <frame.png> [<frame2.png> ...]
// Prints one JSON line: {"whole":[d...], "middle":[d...]} = feature-print distance of each frame to the first frame,
// for the whole picture and for the middle band (where the character sits). Larger = more changed.
import Foundation
import Vision
import CoreImage

let a = CommandLine.arguments
guard a.count >= 3 else { print("usage: clipcheck <first.png> <frame.png> ..."); exit(2) }
let ctx = CIContext()
func fp(_ img: CIImage, middle: Bool) -> VNFeaturePrintObservation? {
  let e = img.extent
  let r = middle ? CGRect(x: e.minX + e.width * 0.12, y: e.minY + e.height * 0.2, width: e.width * 0.76, height: e.height * 0.6) : e
  let crop = img.cropped(to: r)
  guard let cg = ctx.createCGImage(crop, from: crop.extent) else { return nil }
  let q = VNGenerateImageFeaturePrintRequest(); try? VNImageRequestHandler(cgImage: cg).perform([q])
  return q.results?.first
}
func load(_ p: String) -> CIImage? { CIImage(contentsOf: URL(fileURLWithPath: p)) }
guard let f0 = load(a[1]), let w0 = fp(f0, middle: false), let m0 = fp(f0, middle: true) else { print("{\"error\":\"first frame\"}"); exit(3) }
var whole: [Float] = [], mid: [Float] = []
for p in a.dropFirst(2) {
  guard let im = load(p), let w = fp(im, middle: false), let m = fp(im, middle: true) else { whole.append(-1); mid.append(-1); continue }
  var d: Float = 0; try? w.computeDistance(&d, to: w0); whole.append(d)
  var e: Float = 0; try? m.computeDistance(&e, to: m0); mid.append(e)
}
let j = try! JSONSerialization.data(withJSONObject: ["whole": whole, "middle": mid])
print(String(data: j, encoding: .utf8)!)
