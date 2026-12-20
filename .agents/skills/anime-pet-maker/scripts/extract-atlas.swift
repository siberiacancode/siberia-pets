// Extract complete poses. Registration must never move a ball relative to the pet.
import AppKit
import ImageIO
import UniformTypeIdentifiers

let base = [
    ("idle", [250, 250, 250, 250]), ("walk", [130, 130, 130, 130]),
    ("run", [100, 100, 100, 100]), ("sleep", [330, 330, 330, 330]),
    ("happy", [170, 170, 170, 170])
]
let interactions = [
    ("held", [210, 150, 210, 150]), ("fall", [140, 110, 140, 110]),
    ("with_ball", [200, 150, 250, 150])
]
let layouts = ["base": base, "interactions": interactions, "full": base + interactions]
let size = 80, footY = 75, columns = 4
let args = CommandLine.arguments
func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data((message + "\n").utf8))
    exit(1)
}
guard args.count >= 3 else {
    fail("Usage: extract-atlas.swift INPUT OUTPUT [--layout=base|interactions|full] [--aligned] [--grounded-happy] [--scale=NUMBER]")
}
var layout = "base", multiplier = 1.0
for flag in args.dropFirst(3) {
    if flag.hasPrefix("--layout=") { layout = String(flag.dropFirst(9)) }
    else if flag.hasPrefix("--scale="), let value = Double(flag.dropFirst(8)), value.isFinite, value > 0 {
        multiplier = value
    } else if flag != "--aligned" && flag != "--grounded-happy" { fail("Invalid option: \(flag)") }
}
guard let rows = layouts[layout] else { fail("Unknown layout: \(layout)") }
let aligned = args.contains("--aligned")
let output = URL(fileURLWithPath: args[2], isDirectory: true)
guard let source = CGImageSourceCreateWithURL(URL(fileURLWithPath: args[1]) as CFURL, nil),
      let atlas = CGImageSourceCreateImageAtIndex(source, 0, nil) else { fail("Cannot open \(args[1])") }
let width = atlas.width, height = atlas.height
let cell = Double(height) / Double(rows.count)
let scale = Double(size) / cell * multiplier
guard abs(Double(width) / Double(columns) - cell) <= max(1, cell * 0.1) else {
    fail("Expected \(columns) × \(rows.count) approximately square cells. Check --layout or register the sheet first.")
}
try FileManager.default.createDirectory(at: output, withIntermediateDirectories: true)
let space = CGColorSpace(name: CGColorSpace.sRGB)!
var pixels = [UInt8](repeating: 0, count: width * height * 4)
pixels.withUnsafeMutableBytes { bytes in
    let context = CGContext(data: bytes.baseAddress, width: width, height: height,
        bitsPerComponent: 8, bytesPerRow: width * 4, space: space,
        bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)!
    context.draw(atlas, in: CGRect(x: 0, y: 0, width: width, height: height))
}
func image(_ bytes: [UInt8], _ w: Int) -> CGImage {
    let data = Data(bytes) as CFData
    return CGImage(width: w, height: size, bitsPerComponent: 8, bitsPerPixel: 32,
        bytesPerRow: w * 4, space: space,
        bitmapInfo: CGBitmapInfo(rawValue: CGImageAlphaInfo.premultipliedLast.rawValue),
        provider: CGDataProvider(data: data)!, decode: nil, shouldInterpolate: false,
        intent: .defaultIntent)!
}
func savePNG(_ img: CGImage, _ name: String) {
    let dest = CGImageDestinationCreateWithURL(output.appendingPathComponent(name) as CFURL,
        UTType.png.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, img, nil)
    if !CGImageDestinationFinalize(dest) { fail("Cannot write \(name)") }
}

var heldTop = 0
for (row, (name, delays)) in rows.enumerated() {
    var strip = [UInt8](repeating: 0, count: columns * size * size * 4)
    var frames: [CGImage] = []
    for col in 0..<columns {
        let label = "\(name)[\(col)]"
        let x0 = col * width / columns, x1 = (col + 1) * width / columns
        let y0 = row * height / rows.count, y1 = (row + 1) * height / rows.count
        let cw = x1 - x0, ch = y1 - y0
        func sourceIndex(_ p: Int) -> Int { ((y0 + p / cw) * width + x0 + p % cw) * 4 }
        var opaque = (0..<(cw * ch)).map { pixels[sourceIndex($0) + 3] >= 180 }
        var main: [Int] = []
        var mask = [Bool](repeating: false, count: cw * ch)
        for start in opaque.indices where opaque[start] {
            var component = [start], cursor = 0
            opaque[start] = false
            while cursor < component.count {
                let p = component[cursor]
                cursor += 1
                let x = p % cw, y = p / cw
                for (nx, ny) in [(x-1,y),(x+1,y),(x,y-1),(x,y+1)] {
                    guard nx >= 0, nx < cw, ny >= 0, ny < ch else { continue }
                    let n = ny * cw + nx
                    if opaque[n] {
                        component.append(n)
                        opaque[n] = false
                    }
                }
            }
            if component.count > main.count { main = component }
            // Ignore slivers from adjacent rows. Preserve detached props and balls in the gutters.
            let edge = component.contains { $0 < cw || $0 >= cw * (ch - 1) }
            if aligned || (!edge && Double(component.count) * scale * scale >= 1) {
                for p in component { mask[p] = true }
            }
        }
        guard !main.isEmpty, main.count < cw * ch else { fail("\(label): empty or opaque cell") }
        for p in main { mask[p] = true }
        let minY = main.map { $0 / cw }.min()!, maxY = main.map { $0 / cw }.max()!
        let bodyHeight = Int((Double(maxY - minY + 1) * scale).rounded())
        var centerX = Double(cw) / 2
        var top = Double(size) / 2 - Double(ch) * scale / 2
        if !aligned {
            // Anchor by the head when suspended and by the feet when playing ball.
            let anchor = main.filter { p in
                switch name {
                case "held": return p / cw <= minY + (maxY - minY) / 3
                case "with_ball": return p / cw >= maxY - (maxY - minY) / 10
                default: return true
                }
            }.map { $0 % cw }
            centerX = Double(anchor.min()! + anchor.max()! + 1) / 2
            var bottom = footY
            if name == "run" && col % 2 == 1 { bottom -= 4 }
            if name == "happy" && col == 2 && !args.contains("--grounded-happy") { bottom -= 10 }
            if name == "fall" { bottom -= 2 }
            if name == "held" {
                if col == 0 { heldTop = footY + 1 - bodyHeight }
                bottom = heldTop + bodyHeight - 1
            }
            top = Double(bottom + 1) - Double(maxY + 1) * scale
        }
        let left = Double(size) / 2 - centerX * scale
        for p in mask.indices where mask[p] {
            let x = left + (Double(p % cw) + 0.5) * scale
            let y = top + (Double(p / cw) + 0.5) * scale
            guard x >= 0, x < Double(size), y >= 0, y < Double(size) else {
                fail("\(label): pose exceeds canvas. Adjust --scale or registration.")
            }
        }
        var frame = [UInt8](repeating: 0, count: size * size * 4)
        for y in 0..<size {
            let sy = Int(floor((Double(y) + 0.5 - top) / scale))
            if sy < 0 || sy >= ch { continue }
            for x in 0..<size {
                let sx = Int(floor((Double(x) + 0.5 - left) / scale))
                guard sx >= 0, sx < cw, mask[sy * cw + sx] else { continue }
                let si = sourceIndex(sy * cw + sx)
                let fi = (y * size + x) * 4
                let alpha = Int(pixels[si + 3])
                for channel in 0..<3 {
                    frame[fi+channel] = UInt8(min(255, Int(pixels[si+channel]) * 255 / alpha))
                }
                frame[fi+3] = 255
            }
            let start = (y * columns + col) * size * 4
            strip[start..<(start + size * 4)] = frame[(y * size * 4)..<((y + 1) * size * 4)]
        }
        guard frame.contains(255) else { fail("\(label): no visible pixels after scaling") }
        let img = image(frame, size)
        frames.append(img)
        if name == "idle" && col == 0 { savePNG(img, "preview.png") }
        print("\(label) body height \(bodyHeight) px, delay \(delays[col]) ms")
    }
    savePNG(image(strip, columns * size), name + ".png")
    let gif = CGImageDestinationCreateWithURL(output.appendingPathComponent(name + ".gif") as CFURL,
        UTType.gif.identifier as CFString, columns, nil)!
    CGImageDestinationSetProperties(gif, [kCGImagePropertyGIFDictionary: [kCGImagePropertyGIFLoopCount: 0]] as CFDictionary)
    for (frame, delay) in zip(frames, delays) {
        let properties = [kCGImagePropertyGIFDelayTime: Double(delay) / 1000]
        CGImageDestinationAddImage(gif, frame, [kCGImagePropertyGIFDictionary: properties] as CFDictionary)
    }
    if !CGImageDestinationFinalize(gif) { fail("Cannot write \(name).gif") }
}
