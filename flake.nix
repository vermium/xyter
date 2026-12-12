{
  description = "A Nix-flake-based Node.js development environment for Xyter";

  inputs = {
    flake-utils.url = "github:numtide/flake-utils";
    nixpkgs.url = "github:nixos/nixpkgs/nixos-26.11";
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
            # Schema engine for the Prisma CLI on NixOS. Same release as package.json.
            prisma-engines_7
          ];
        };
      });
}
