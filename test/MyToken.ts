import hre from "hardhat";
import { expect } from "chai";
import { MyToken } from "../typechain-types";
import { HardhatEthersSigner } from "@nomicfoundation/hardhat-ethers/signers";

const mintingAmount = 100n;
const decimals = 18n;

describe("My Token", () => {
  let myTokenC: MyToken;
  let signers: HardhatEthersSigner[];

  beforeEach("should deploy", async () => {
    signers = await hre.ethers.getSigners();

    myTokenC = await hre.ethers.deployContract("MyToken", [
      "MyToken",
      "MT",
      decimals,
      mintingAmount,
      signers[1].address,
      signers[2].address,
      signers[3].address,
    ]);
  });

  describe("Basic state value check", () => {
    it("should return name", async () => {
      expect(await myTokenC.name()).equal("MyToken");
    });

    it("should return symbol", async () => {
      expect(await myTokenC.symbol()).equal("MT");
    });

    it("should return decimals", async () => {
      expect(await myTokenC.decimals()).equal(decimals);
    });

    it("should return 100 totalSupply", async () => {
      expect(await myTokenC.totalSupply()).equal(
        mintingAmount * 10n ** decimals,
      );
    });
  });

  describe("Mint", () => {
    it("should return 100MT balance for signer 0", async () => {
      const signer0 = signers[0];

      expect(await myTokenC.balanceOf(signer0.address)).equal(
        mintingAmount * 10n ** decimals,
      );
    });
  });

  describe("Transfer", () => {
    it("should have 0.5MT", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];

      await expect(
        myTokenC.transfer(
          hre.ethers.parseUnits("0.5", Number(decimals)),
          signer1.address,
        ),
      )
        .to.emit(myTokenC, "Transfer")
        .withArgs(
          signer0.address,
          signer1.address,
          hre.ethers.parseUnits("0.5", Number(decimals)),
        );

      expect(await myTokenC.balanceOf(signer1.address)).equal(
        hre.ethers.parseUnits("0.5", Number(decimals)),
      );
    });

    it("should be reverted with insufficient balance error", async () => {
      const signer1 = signers[1];

      await expect(
        myTokenC.transfer(
          hre.ethers.parseUnits(
            (mintingAmount + 1n).toString(),
            Number(decimals),
          ),
          signer1.address,
        ),
      ).to.be.revertedWith("insufficient balance");
    });
  });

  describe("TransferFrom", () => {
    it("should emit Approval event", async () => {
      const signer1 = signers[1];

      await expect(
        myTokenC.approve(
          signer1.address,
          hre.ethers.parseUnits("10", Number(decimals)),
        ),
      )
        .to.emit(myTokenC, "Approval")
        .withArgs(
          signer1.address,
          hre.ethers.parseUnits("10", Number(decimals)),
        );
    });

    it("should be reverted with insufficient allowance error", async () => {
      const signer0 = signers[0];
      const signer1 = signers[1];

      await expect(
        myTokenC
          .connect(signer1)
          .transferFrom(
            signer0.address,
            signer1.address,
            hre.ethers.parseUnits("1", Number(decimals)),
          ),
      ).to.be.revertedWith("insufficient allowance");
    });

    it("approve & transferFrom", async () => {
      const s0 = signers[0];
      const s1 = signers[1];
      const amount = hre.ethers.parseUnits("10", Number(decimals));

      await myTokenC.approve(s1.address, amount);

      await myTokenC.connect(s1).transferFrom(s0.address, s1.address, amount);

      expect(await myTokenC.balanceOf(s1.address)).equal(amount);
    });
  });

  describe("Multi Manager", () => {
    it("manager가 아닌 주소는 setRewardPerBlock을 실행할 수 없다", async () => {
      const nonManager = signers[4];

      await expect(
        myTokenC.connect(nonManager).setRewardPerBlock(100),
      ).to.be.revertedWith("You are not a manager");
    });

    it("모든 manager가 confirm하지 않으면 setRewardPerBlock을 실행할 수 없다", async () => {
      const manager1 = signers[1];
      const manager2 = signers[2];

      await myTokenC.connect(manager1).confirm();
      await myTokenC.connect(manager2).confirm();

      await expect(
        myTokenC.connect(manager1).setRewardPerBlock(100),
      ).to.be.revertedWith("Not all confirmed yet");
    });

    it("모든 manager가 confirm하면 setRewardPerBlock을 실행할 수 있다", async () => {
      const manager1 = signers[1];
      const manager2 = signers[2];
      const manager3 = signers[3];

      await myTokenC.connect(manager1).confirm();
      await myTokenC.connect(manager2).confirm();
      await myTokenC.connect(manager3).confirm();

      await myTokenC.connect(manager1).setRewardPerBlock(100);

      expect(await myTokenC.rewardPerBlock()).equal(100);
    });
  });
});
