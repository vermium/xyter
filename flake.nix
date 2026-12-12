{
  description = "A Nix-flake-based Node.js development environment for Xyter";

  inputs = {
    flake-utils.url = "github:numtide/flake-utils";
    nixpkgs.url = "github:nixos/nixpkgs/nixpkgs-unstable";
  };

  outputs = { self, flake-utils, nixpkgs }:
    flake-utils.lib.eachDefaultSystem (system:
      let
        overlays = [ (self: super: { nodejs = super.nodejs_26; }) ];
        pkgs = import nixpkgs { inherit overlays system; };
      in {
        devShells.default = pkgs.mkShell {
          packages = with pkgs; [
            docker
            nodejs
            # Same Prisma 6 release as package.json. Its setup hook exports the
            # engine paths Prisma looks for on NixOS.
            prisma-engines_6
          ];
        };
      });
}
