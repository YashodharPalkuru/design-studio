// swift-tools-version: 5.9
import PackageDescription

let package = Package(
    name: "Monodot",
    platforms: [.iOS(.v16)],
    products: [.library(name: "Monodot", targets: ["Monodot"])],
    targets: [.target(name: "Monodot")]
)
