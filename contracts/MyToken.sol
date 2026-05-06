// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract MyToken {
    event Transfer(address indexed from, address indexed to, uint256 value);
    event Approval(address indexed spender, uint256 amount);

    string public name;
    string public symbol;
    uint8 public decimals;

    uint256 public totalSupply;
    uint256 public rewardPerBlock;

    mapping(address => uint256) public balanceOf;
    mapping(address => mapping(address => uint256)) public allowance;

    mapping(address => bool) public managers;
    mapping(address => bool) public confirmed;
    address[] public managerList;

    constructor(
        string memory _name,
        string memory _symbol,
        uint8 _decimal,
        uint256 _amount,
        address manager1,
        address manager2,
        address manager3
    ) {
        name = _name;
        symbol = _symbol;
        decimals = _decimal;

        managers[manager1] = true;
        managers[manager2] = true;
        managers[manager3] = true;

        managerList.push(manager1);
        managerList.push(manager2);
        managerList.push(manager3);

        _mint(_amount * 10 ** uint256(decimals), msg.sender);
    }

    modifier onlyManager() {
        require(managers[msg.sender], "You are not a manager");
        _;
    }

    modifier onlyAllConfirmed() {
        require(managers[msg.sender], "You are not a manager");

        for (uint256 i = 0; i < managerList.length; i++) {
            require(confirmed[managerList[i]], "Not all confirmed yet");
        }

        _;
    }

    function confirm() external onlyManager {
        confirmed[msg.sender] = true;
    }

    function setRewardPerBlock(uint256 _amount) external onlyAllConfirmed {
        rewardPerBlock = _amount;
    }

    function approve(address spender, uint256 amount) external {
        allowance[msg.sender][spender] = amount;
        emit Approval(spender, amount);
    }

    function transferFrom(address from, address to, uint256 amount) external {
        address spender = msg.sender;
        require(allowance[from][spender] >= amount, "insufficient allowance");

        allowance[from][spender] -= amount;
        balanceOf[from] -= amount;
        balanceOf[to] += amount;

        emit Transfer(from, to, amount);
    }

    function _mint(uint256 amount, address owner) internal {
        totalSupply += amount;
        balanceOf[owner] += amount;

        emit Transfer(address(0), owner, amount);
    }

    function transfer(uint256 amount, address to) external {
        require(balanceOf[msg.sender] >= amount, "insufficient balance");

        balanceOf[msg.sender] -= amount;
        balanceOf[to] += amount;

        emit Transfer(msg.sender, to, amount);
    }
}